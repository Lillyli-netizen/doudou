import { _decorator, Component, Graphics, Color, UITransform, EventTouch, Node, Label, Layers, view, Vec3 } from 'cc';
const { ccclass } = _decorator;

type Gem = 0 | 1 | 2;
type Selection = { source: 'board' | 'tray'; color: Gem; cells: number[] };

@ccclass('GridDemo')
export class GridDemo extends Component {
    private readonly columns = 4;
    private readonly cellSize = 112;
    private readonly traySize = 8;
    private readonly targets: Gem[] = [1, 1, 2, 2, 1, 1, 2, 2, 1, 1, 2, 2, 1, 1, 2, 2];
    private board: Gem[] = [2, 2, 1, 1, 2, 2, 1, 1, 2, 2, 1, 1, 2, 2, 1, 1];
    private tray: Gem[] = new Array(this.traySize).fill(0);
    private selection: Selection | null = null;
    private message!: Label;
    private graphics!: Graphics;

    start() {
        this.node.getComponent(UITransform)!.setContentSize(680, 1150);
        this.graphics = this.node.getComponent(Graphics)!;
        this.addText('豆豆集', 0, 500, 42);
        this.addText('把同色钻石放回对应的颜色区域', 0, 440, 26);
        this.message = this.addText('先点击一组钻石，再点击暂存区', 0, -320, 25);
        this.addText('暂存区', 0, -105, 25);
        this.addText('重新开始', 0, -480, 28);
        this.node.on(Node.EventType.TOUCH_START, this.onTouch, this);
        this.redraw();
    }

    protected onDestroy() {
        this.node.off(Node.EventType.TOUCH_START, this.onTouch, this);
    }

    private addText(text: string, x: number, y: number, fontSize: number): Label {
        const node = new Node('Text');
        node.layer = Layers.Enum.UI_2D;
        this.node.addChild(node);
        node.setPosition(x, y);
        const label = node.addComponent(Label);
        label.string = text;
        label.fontSize = fontSize;
        label.lineHeight = fontSize + 10;
        label.color = new Color(71, 62, 81);
        return label;
    }

    private onTouch(event: EventTouch) {
        // 触点换算：getUILocation 以可视区左下角为原点；棋盘节点位于画布中心，
        // 因此减去可视区半宽/半高得到节点本地坐标（不能用 convertToNodeSpaceAR(Vec2)，z 缺失会产生 NaN）
        const ui = event.getUILocation();
        const visible = view.getVisibleSize();
        const p = new Vec3(ui.x - visible.width / 2, ui.y - visible.height / 2, 0);
        if (p.y >= -510 && p.y <= -450) {
            this.board = [2, 2, 1, 1, 2, 2, 1, 1, 2, 2, 1, 1, 2, 2, 1, 1];
            this.tray.fill(0);
            this.selection = null;
            this.message.string = '先点击一组钻石，再点击暂存区';
        } else if (p.x >= -224 && p.x < 224 && p.y >= 0 && p.y < 448) {
            const column = Math.floor((p.x + 224) / this.cellSize);
            const row = Math.floor((448 - p.y) / this.cellSize);
            this.selectBoard(row * this.columns + column);
        } else if (p.x >= -256 && p.x < 256 && p.y >= -235 && p.y < -155) {
            this.selectTray(Math.floor((p.x + 256) / 64));
        }
        this.redraw();
    }

    private selectBoard(index: number) {
        if (this.selection && this.board[index] === 0) {
            const color = this.selection.color;
            if (this.targets[index] !== color) {
                this.message.string = '请点击同颜色的空位';
                return;
            }
            const emptyTargets = this.targets.map((target, i) => target === color && this.board[i] === 0 ? i : -1).filter(i => i >= 0);
            if (emptyTargets.length < this.selection.cells.length) {
                this.message.string = '空位还不够，先腾出空间';
                return;
            }
            const ordered = [index, ...emptyTargets.filter(i => i !== index)];
            this.selection.cells.forEach((source, i) => {
                this.board[ordered[i]] = color;
                if (this.selection!.source === 'board') this.board[source] = 0;
                else this.tray[source] = 0;
            });
            this.selection = null;
            this.message.string = this.board.every((gem, i) => gem === this.targets[i])
                ? '画作完成！点击下方重新开始' : '选中下一组，继续归位';
            return;
        }
        const color = this.board[index];
        if (!color || color === this.targets[index]) return;
        const cells: number[] = [];
        const pending = [index];
        const visited = new Set<number>();
        while (pending.length) {
            const current = pending.pop()!;
            if (visited.has(current) || this.board[current] !== color || this.board[current] === this.targets[current]) continue;
            visited.add(current);
            cells.push(current);
            const row = Math.floor(current / this.columns);
            const col = current % this.columns;
            if (row > 0) pending.push(current - this.columns);
            if (row < 3) pending.push(current + this.columns);
            if (col > 0) pending.push(current - 1);
            if (col < 3) pending.push(current + 1);
        }
        this.selection = { source: 'board', color, cells };
        this.message.string = '点击暂存区，或同颜色的空位';
    }

    private selectTray(index: number) {
        if (this.selection?.source === 'board') {
            const empty = this.tray.map((gem, i) => gem === 0 ? i : -1).filter(i => i >= 0);
            if (empty.length < this.selection.cells.length) {
                this.message.string = '暂存区空间不足';
                return;
            }
            const color = this.selection.color;
            this.selection.cells.forEach((source, i) => { this.board[source] = 0; this.tray[empty[i]] = color; });
            this.selection = null;
            this.message.string = '空间腾出来了，选择另一组钻石';
        } else if (this.tray[index]) {
            const color = this.tray[index];
            this.selection = { source: 'tray', color, cells: this.tray.map((gem, i) => gem === color ? i : -1).filter(i => i >= 0) };
            this.message.string = '点击画上同颜色的空位';
        }
    }

    private redraw() {
        const g = this.graphics;
        g.clear();
        // 背景奶油色（运行时相机 clearColor 在自定义渲染管线下未生效，改为直接画底色矩形）
        const visible = view.getVisibleSize();
        g.fillColor = new Color(251, 246, 242, 255);
        g.rect(-visible.width / 2 - 2, -visible.height / 2 - 2, visible.width + 4, visible.height + 4);
        g.fill();
        for (let i = 0; i < this.board.length; i++) {
            const x = -224 + (i % 4) * 112;
            const y = 336 - Math.floor(i / 4) * 112;
            g.fillColor = this.targets[i] === 1 ? new Color(248, 213, 210) : new Color(204, 229, 237);
            g.roundRect(x + 3, y + 3, 106, 106, 13); g.fill();
            if (this.board[i]) this.drawGem(x + 56, y + 56, this.board[i], this.selection?.source === 'board' && this.selection.cells.includes(i));
        }
        for (let i = 0; i < this.traySize; i++) {
            const x = -256 + i * 64;
            g.fillColor = new Color(226, 220, 228);
            g.roundRect(x + 3, -225, 58, 58, 10); g.fill();
            if (this.tray[i]) this.drawGem(x + 32, -196, this.tray[i], this.selection?.source === 'tray' && this.selection.cells.includes(i), 20);
        }
        g.fillColor = new Color(217, 203, 223);
        g.roundRect(-110, -510, 220, 60, 18); g.fill();
    }

    private drawGem(x: number, y: number, gem: Gem, selected = false, radius = 38) {
        const g = this.graphics;
        g.fillColor = gem === 1 ? new Color(225, 105, 126) : new Color(79, 160, 187);
        if (selected) y += 10;
        g.circle(x, y, radius); g.fill();
        g.fillColor = new Color(255, 255, 255, 150);
        g.circle(x - radius * 0.3, y + radius * 0.3, radius * 0.17); g.fill();
    }
}
