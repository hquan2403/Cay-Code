@@unit js-3 | js | Nền tảng | Vòng lặp | js
@@summary
Để máy làm việc lặp đi lặp lại thay bạn, dù là 10 lần hay 10 triệu lần.
@@goals
- Viết vòng for có điểm đầu, điểm dừng, bước nhảy
- Dùng while khi chưa biết trước số lần lặp
- Lồng vòng lặp để xử lý dữ liệu hai chiều
@@guide
- Khi rối, lấy giấy ghi giá trị của từng biến qua mỗi vòng lặp.
- Lỗi phổ biến nhất là lệch một: thừa hoặc thiếu vòng cuối. Hãy thử với n = 1.
- Lỡ viết vòng lặp vô hạn cũng không sao. Trang sẽ tự dừng code sau vài giây.
@@project
In ra bảng cửu chương từ 2 đến 9, căn cột cho thẳng hàng.
@@docs
- MDN: Vòng lặp | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Loops_and_iteration

@@lesson js-tong | Tổng từ 1 đến n | easy | 5
@@theory
Vòng `for` có ba phần, ngăn cách bằng dấu chấm phẩy:

```js run
for (let i = 1; i <= 3; i++) {
  console.log('Vòng thứ', i)
}
```

1. `let i = 1`: chạy một lần lúc bắt đầu
2. `i <= 3`: kiểm tra trước mỗi vòng, sai thì dừng
3. `i++`: chạy sau mỗi vòng

Một mẫu rất hay gặp là **biến tích lũy**: tạo biến trước vòng lặp, cộng dồn trong vòng lặp, dùng kết quả sau vòng lặp.

```js
let tich = 1
for (let i = 1; i <= 5; i++) tich *= i
// tich là 120
```
@@task
Viết hàm `tong(n)` trả về tổng các số nguyên từ 1 đến `n`. Nếu `n` nhỏ hơn 1, trả về 0.
@@starter
function tong(n) {
  let ketQua = 0
  // lặp từ 1 đến n và cộng dồn vào ketQua

  return ketQua
}

console.log(tong(5))
@@solution
function tong(n) {
  let ketQua = 0
  for (let i = 1; i <= n; i++) {
    ketQua += i
  }
  return ketQua
}

console.log(tong(5))
@@tests
test('tong(5) là 15', () => { expect(tong(5)).toBe(15) })
test('tong(1) là 1', () => { expect(tong(1)).toBe(1) })
test('tong(100) là 5050', () => { expect(tong(100)).toBe(5050) })
test('n nhỏ hơn 1 thì là 0', () => { expect(tong(0)).toBe(0); expect(tong(-4)).toBe(0) })
@@hints
- Vòng lặp cần chạy cả khi i bằng n, nên điều kiện là i <= n.
- Đặt return ở sau vòng lặp. Nếu để bên trong, hàm kết thúc ngay ở vòng đầu.

@@lesson js-while | Đếm chữ số với while | easy | 5
@@theory
Khi không biết trước phải lặp bao nhiêu lần, dùng `while`: lặp chừng nào điều kiện còn đúng.

```js run
let tien = 100
let nam = 0
while (tien < 200) {
  tien = tien * 1.1
  nam++
}
console.log(`Sau ${nam} năm tiền tăng gấp đôi`)
```

Trong thân vòng lặp **phải có gì đó thay đổi** để điều kiện có lúc sai. Nếu không, vòng lặp chạy mãi.

`break` thoát vòng lặp ngay lập tức. `continue` bỏ qua phần còn lại và sang vòng kế.

`Math.floor(x)` làm tròn xuống: `Math.floor(123 / 10)` là `12`, tức là bỏ đi chữ số cuối.
@@task
Viết hàm `demChuSo(n)` trả về số chữ số của số nguyên không âm `n`. Dùng vòng lặp và phép chia, không đổi sang chuỗi.

Ví dụ: `demChuSo(2026)` là `4`, `demChuSo(0)` là `1`.
@@starter
function demChuSo(n) {
  let dem = 0

  return dem
}

console.log(demChuSo(2026))
@@solution
function demChuSo(n) {
  let dem = 1
  while (n >= 10) {
    n = Math.floor(n / 10)
    dem++
  }
  return dem
}

console.log(demChuSo(2026))
@@tests
test('2026 có 4 chữ số', () => { expect(demChuSo(2026)).toBe(4) })
test('0 có 1 chữ số', () => { expect(demChuSo(0)).toBe(1) })
test('9 và 10', () => { expect(demChuSo(9)).toBe(1); expect(demChuSo(10)).toBe(2) })
test('Không đổi sang chuỗi', () => { expect(/String\(|toString|\.length|\$\{n/.test(source), 'code có đổi sang chuỗi').toBe(false) })
@@hints
- Mỗi lần chia cho 10 và làm tròn xuống là mất đi một chữ số.
- Số nào cũng có ít nhất 1 chữ số, nên bắt đầu đếm từ 1 và lặp khi n >= 10.

@@lesson js-fizzbuzz | FizzBuzz | easy | 6
@@theory
FizzBuzz là câu hỏi phỏng vấn kinh điển, kết hợp vòng lặp với rẽ nhánh.

Bài này cần gom kết quả vào một **mảng**. Mảng là danh sách có thứ tự; `push` thêm phần tử vào cuối:

```js run
const ds = []
ds.push('a')
ds.push('b')
console.log(ds, ds.length)
```

Điểm mấu chốt là **thứ tự điều kiện**. Số 15 vừa chia hết cho 3, vừa chia hết cho 5. Nếu kiểm tra 3 trước, bạn sẽ không bao giờ tới được nhánh "cả hai".
@@task
Viết hàm `fizzBuzz(n)` trả về mảng gồm `n` phần tử, ứng với các số từ 1 đến `n`:

- Chia hết cho cả 3 và 5: `'FizzBuzz'`
- Chỉ chia hết cho 3: `'Fizz'`
- Chỉ chia hết cho 5: `'Buzz'`
- Còn lại: chính số đó
@@starter
function fizzBuzz(n) {
  const ketQua = []

  return ketQua
}

console.log(fizzBuzz(15))
@@solution
function fizzBuzz(n) {
  const ketQua = []
  for (let i = 1; i <= n; i++) {
    if (i % 15 === 0) ketQua.push('FizzBuzz')
    else if (i % 3 === 0) ketQua.push('Fizz')
    else if (i % 5 === 0) ketQua.push('Buzz')
    else ketQua.push(i)
  }
  return ketQua
}

console.log(fizzBuzz(15))
@@tests
test('5 số đầu', () => { expect(fizzBuzz(5)).toEqual([1, 2, 'Fizz', 4, 'Buzz']) })
test('Số 15 là FizzBuzz', () => { expect(fizzBuzz(15)[14]).toBe('FizzBuzz') })
test('Đủ n phần tử', () => { expect(fizzBuzz(30)).toHaveLength(30) })
test('n = 0 cho mảng rỗng', () => { expect(fizzBuzz(0)).toEqual([]) })
@@hints
- Kiểm tra trường hợp chia hết cho cả hai trước tiên.
- Chia hết cho cả 3 và 5 nghĩa là chia hết cho 15.

@@lesson js-tam-giac | Vẽ tam giác sao | medium | 7
@@theory
Đặt một vòng lặp trong vòng lặp khác: với mỗi vòng ngoài, vòng trong chạy **trọn vẹn** từ đầu.

```js run
for (let hang = 1; hang <= 2; hang++) {
  let dong = ''
  for (let cot = 1; cot <= 3; cot++) {
    dong += `[${hang},${cot}]`
  }
  console.log(dong)
}
```

Hãy nghĩ vòng ngoài là **hàng**, vòng trong là **cột**.

Với riêng việc lặp lại một chuỗi, JavaScript có sẵn `'*'.repeat(3)`, cho ra `'***'`. Còn `mang.join('\n')` nối các phần tử của mảng, giữa chúng là dấu xuống dòng.
@@task
Viết hàm `tamGiac(n)` trả về một chuỗi vẽ tam giác cân cao `n` dòng. Với `n = 3`:

```
  *
 ***
*****
```

Dòng thứ `i` có `n - i` dấu cách ở đầu, rồi `2 * i - 1` dấu sao. Không có dấu cách ở cuối dòng. Các dòng cách nhau bằng `\n`.
@@starter
function tamGiac(n) {
  const cacDong = []

  return cacDong.join('\n')
}

console.log(tamGiac(3))
@@solution
function tamGiac(n) {
  const cacDong = []
  for (let i = 1; i <= n; i++) {
    cacDong.push(' '.repeat(n - i) + '*'.repeat(2 * i - 1))
  }
  return cacDong.join('\n')
}

console.log(tamGiac(3))
@@tests
test('n = 1', () => { expect(tamGiac(1)).toBe('*') })
test('n = 3', () => { expect(tamGiac(3)).toBe('  *\n ***\n*****') })
test('n = 5 có 5 dòng, dòng cuối 9 sao', () => { const d = tamGiac(5).split('\n'); expect(d.length, 'số dòng').toBe(5); expect(d[4], 'dòng cuối').toBe('*********') })
@@hints
- Tính thử cho n = 3: dòng 1 có 2 dấu cách và 1 sao, dòng 2 có 1 dấu cách và 3 sao.
- Trong vòng lặp, ghép ' '.repeat(...) với '*'.repeat(...) rồi push vào cacDong.

@@quiz js-3-quiz | Ôn tập: Vòng lặp
? Vòng lặp này chạy mấy lần?
```js
for (let i = 0; i < 5; i++) {}
```
- 4
+ 5
- 6
- Vô hạn
> i nhận các giá trị 0, 1, 2, 3, 4. Tổng cộng 5 lần.
? continue làm gì?
- Dừng hẳn vòng lặp
+ Bỏ phần còn lại của vòng hiện tại, sang vòng kế
- Chạy lại vòng hiện tại
- Thoát khỏi hàm
> Dừng hẳn vòng lặp là break. Thoát khỏi hàm là return.
? Lỗi ở đoạn code này là gì?
```js
let n = 3
while (n > 0) {
  console.log(n)
}
```
- Thiếu dấu chấm phẩy
- n phải là const
+ n không bao giờ thay đổi nên lặp vô hạn
- while không dùng được với số
> Cần n-- trong thân vòng lặp để điều kiện có lúc sai.
