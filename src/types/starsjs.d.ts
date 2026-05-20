declare module "stars.js/src/components/galaxy/galaxy/galaxy.class.js" {
  export class Galaxy {
    constructor(canvas: HTMLCanvasElement);
    stop(hideCanvas?: boolean): void;
    resizeCanvas(stopAnimation?: boolean): void;
    updatePhysics(params: { accelerateY?: number }): void;
    stats?: { dom: HTMLElement };
  }
}
