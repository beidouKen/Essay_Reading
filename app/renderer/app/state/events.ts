/** Stage0 占位，后续可做跨组件事件 */

export function emit(_event: string, _payload?: unknown): void {}
export function on(_event: string, _handler: (payload?: unknown) => void): () => void {
  return () => {}
}
