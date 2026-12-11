import { _decorator, Component, Node, director, Canvas, Camera, UITransform, Graphics, Layers, view, ResolutionPolicy, Color } from 'cc';
import { GridDemo } from './GridDemo';
const { ccclass } = _decorator;

/**
 * 场景引导：运行时搭建 Canvas + 2D 正交相机 + Grid 节点。
 * main.scene 里只有一个挂了本组件的空节点，画布/相机不进序列化，避免手写复杂场景结构。
 */
@ccclass('Bootstrap')
export class Bootstrap extends Component {

    onLoad() {
        // 竖屏基准分辨率（M1 明确事项之一）
        view.setDesignResolutionSize(720, 1280, ResolutionPolicy.FIXED_HEIGHT);

        const scene = director.getScene()!;

        const canvas = new Node('Canvas');
        scene.addChild(canvas);
        canvas.layer = Layers.Enum.UI_2D;
        const canvasComp = canvas.addComponent(Canvas);

        const camNode = new Node('Camera');
        canvas.addChild(camNode);
        camNode.layer = Layers.Enum.UI_2D;
        camNode.setPosition(0, 0, 1000);
        const cam = camNode.addComponent(Camera);
        cam.projection = Camera.ProjectionType.ORTHO;
        cam.clearFlags = Camera.ClearFlag.SOLID;
        cam.backgroundColor = new Color(251, 246, 242, 255);
        cam.priority = 1073741824;
        cam.visibility = Layers.Enum.UI_2D;
        cam.near = 1;
        cam.far = 2000;
        cam.orthoHeight = 640; // 1280 高的一半；Canvas 会按可视区自动校正
        canvasComp.cameraComponent = cam;

        const grid = new Node('Grid');
        canvas.addChild(grid);
        grid.layer = Layers.Enum.UI_2D;
        grid.addComponent(UITransform);
        grid.addComponent(Graphics);
        grid.addComponent(GridDemo);
    }
}
