/** What every 3D scene hands back to <Scene>. */
export type SceneApi = {
  resize(w: number, h: number): void;
  frame(t: number, dt: number): void;
  dispose(): void;
};
export type Make<T extends SceneApi> = (canvas: HTMLCanvasElement, small: boolean) => T;
