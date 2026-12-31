/** Nối vào cuối code khi chấm kiểu, xem phần @@types trong các bài TypeScript. */
export const TYPE_PRELUDE =
  'type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends (<T>() => T extends Y ? 1 : 2) ? true : false\n' +
  'type Expect<T extends true> = T'
