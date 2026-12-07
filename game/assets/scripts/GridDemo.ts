import { _decorator, Component, Graphics, Color, UITransform, EventTouch, Node } from 'cc';
const { ccclass } = _decorator;

/**
 * 12/2 第一块砖：可点亮的竖屏小网格。
 * 点击格子循环切换色号（灰→1红→2黄→3绿→4蓝→5紫→灰），用于验证：
 * 网格渲染、点击命中、多色区分。滑填手感是下一块砖的事。
 * 正式关卡不走这里，走关卡 JSON + 像素图管线。
 */

// 临时演示调色板（正式关卡色号由关卡 JSON 定义）
const PALETTE: ReadonlyArray<Color> = [
    new Color(228, 74, 74, 255),    // 1 红
    new Color(250, 176, 44, 255),   // 2 黄
    new Color(90, 178, 88, 255),    // 3 绿
    new Color(66, 133, 244, 255),   // 4 蓝
    new Color(146, 96, 191, 255),   // 5 紫
];
const EMPTY = new Color(242, 242, 246, 255);
const GRID_LINE = new Color(200, 200, 208, 255);

@ccclass('GridDemo')
export class GridDemo extends Component {

    /** 列数（竖屏：列少行多） */
    public cols = 5;
    /** 行数 */
    public rows = 8;
    /** 单格边长（设计分辨率 720x1280 逻辑像素） */
    public cellSize = 110;
    /** 格间距 */
    public gap = 6;

    /** 每格当前色号：0 = 未填，1..n = 调色板序号 */
    private cells: number[] = [];

    start() {
        this.cells = new Array(this.cols * this.rows).fill(0);
        if (!this.node.getComponent(Graphics)) {
            this.node.addComponent(Graphics);
        }
        // 命中区必须覆盖整个网格：UITransform 尺寸 = 网格总宽高（否则点击换算为 NaN）
        const pitch = this.cellSize + this.gap;
        this.node.getComponent(UITransform)!.setContentSize(
            this.cols * pitch - this.gap,
            this.rows * pitch - this.gap,
        );
        this.redraw();
        this.node.on(Node.EventType.TOUCH_START, this.onTouch, this);
    }

    protected onDestroy(): void {
        this.node.off(Node.EventType.TOUCH_START, this.onTouch, this);
    }

    private onTouch(e: EventTouch) {
        const uit = this.node.getComponent(UITransform)!;
        const p = uit.convertToNodeSpaceAR(e.getUILocation());
        const pitch = this.cellSize + this.gap;
        const totalW = this.cols * pitch - this.gap;
        const totalH = this.rows * pitch - this.gap;
        if (Math.abs(p.x) > totalW / 2 || Math.abs(p.y) > totalH / 2) {
            return; // 点在网格外
        }
        const c = Math.floor((p.x + totalW / 2) / pitch);
        const r = this.rows - 1 - Math.floor((p.y + totalH / 2) / pitch);
        const idx = r * this.cols + c;
        this.cells[idx] = (this.cells[idx] + 1) % (PALETTE.length + 1);
        this.redraw();
        console.log(`[GridDemo] cell(${r},${c}) -> 色号 ${this.cells[idx]}`);
    }

    private redraw() {
        const g = this.node.getComponent(Graphics)!;
        g.clear();
        const pitch = this.cellSize + this.gap;
        const totalW = this.cols * pitch - this.gap;
        const totalH = this.rows * pitch - this.gap;
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const idx = r * this.cols + c;
                const x = -totalW / 2 + c * pitch;
                const y = totalH / 2 - (r + 1) * this.cellSize - r * this.gap;
                g.fillColor = this.cells[idx] === 0
                    ? EMPTY
                    : PALETTE[(this.cells[idx] - 1) % PALETTE.length];
                g.rect(x, y, this.cellSize, this.cellSize);
                g.fill();
            }
        }
        // 网格线：叠一层描边，方便小屏上分辨格子边界
        g.strokeColor = GRID_LINE;
        g.lineWidth = 2;
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const x = -totalW / 2 + c * pitch;
                const y = totalH / 2 - (r + 1) * this.cellSize - r * this.gap;
                g.rect(x, y, this.cellSize, this.cellSize);
                g.stroke();
            }
        }
    }
}
