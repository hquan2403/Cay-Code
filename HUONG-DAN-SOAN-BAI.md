# Hướng dẫn soạn bài Python và Java

Bạn chỉ cần viết file Markdown. Trang chủ, lộ trình, trang bài tập, trang dự án, điểm, huy hiệu và phần chấm bài đều tự tạo từ các file đó.

| Bạn soạn | Thư mục của bạn | Mọi mã bắt đầu bằng |
| --- | --- | --- |
| Python | `src/content/python/` | `py-` |
| Java | `src/content/java/` | `jv-` |

Bạn không cần sửa file nào ngoài thư mục này.

## Soạn chương đầu tiên

Cần có Node.js 22.18 trở lên. Không cần cài Python hay JDK.

1. Mở dự án, chạy `npm install`, rồi `npm run dev`. Trang mở ở http://localhost:5173. Sau này mỗi lần lấy bản mới thì chạy lại `npm install`.
2. Chép `_mau-chuong.md` thành `01-ten-chuong.md` trong cùng thư mục. File có tên bắt đầu bằng `_` là file mẫu, không hiện trên web.
3. Đổi mọi mã có chữ `mau` trong file thành mã của bạn, ví dụ `py-mau-ham` thành `py-ham-cong`.
4. Chọn Python hoặc Java ở góc trên bên trái. Chương mới hiện ra ngay khi bạn lưu file.
5. Kiểm tra:

```bash
npm run check-lessons -- python
npm run check-lessons -- java --browser
```

Lệnh này chạy lời giải mẫu của bạn qua bài chấm, và báo nếu code ban đầu đã đạt sẵn. Java cần thêm `--browser`, máy phải có Chrome và `npm run dev` đang chạy ở một cửa sổ khác. Muốn kiểm tra một bài thì thay tên ngôn ngữ bằng mã bài.

File viết sai sẽ bị bỏ qua, và trang hiện một thanh đỏ ghi rõ file nào sai ở đâu.

## Lộ trình

Lộ trình có ba tầng: **chặng**, **chương**, **bài**.

- **Chặng** khai báo trong `course.ts`. Hiện có sẵn một chặng cơ bản. Muốn thêm thì chép một mục trong `tracks` rồi đổi `id`, tên, màu và `badge` (chữ viết tắt hiện trên icon khi chặng chưa có hình riêng). Thứ tự trong file là thứ tự trên web.
- **Chương** là một file `.md`. Thứ tự theo tên file, nên hãy đánh số `01-`, `02-`.
- **Bài** nằm trong file chương, theo đúng thứ tự bạn viết.

Chương quá khó so với người mới thì thêm phần `@@later`, nội dung là khi nào nên quay lại, ví dụ "Khi đã làm xong một dự án." Chương đó xếp cuối chặng và nút Bài tiếp theo bỏ qua nó. Dự án thì nên đặt ngay sau chương cuối cùng mà nó cần, đừng dồn hết về cuối.

## Cấu trúc một chương

Dòng bắt đầu bằng `@@` mở một phần mới.

```text
@@unit <mã chương> | <mã chặng> | <giai đoạn> | <tên chương> | <python hoặc java>
@@summary    chương này dạy gì
@@goals      học xong làm được gì, mỗi dòng bắt đầu bằng "- "
@@guide      lời khuyên cách học, mỗi dòng bắt đầu bằng "- "
@@project    một việc để tự làm thêm, không chấm
@@later      chỉ dùng cho chương để dành: khi nào nên quay lại học
@@docs       - Tên tài liệu | https://...

@@lesson <mã bài> | <tên bài> | easy, medium hoặc hard | <số phút>
@@theory     lý thuyết
@@task       đề bài
@@input      dữ liệu nhập mẫu, chỉ cần khi bài đọc bàn phím
@@starter    code ban đầu
@@solution   lời giải mẫu
@@tests      bài chấm
@@hints      gợi ý, mỗi dòng bắt đầu bằng "- ", mở dần từng cái

@@quiz <mã bài> | <tên bài trắc nghiệm>
```

- **Giai đoạn** là dòng chữ nhỏ trên lộ trình, ví dụ "Nền tảng". Các chương liền nhau cùng giai đoạn được gom lại.
- Trong lý thuyết, khối code mở bằng ` ```python run ` hoặc ` ```java run ` sẽ có nút bấm chạy thử.
- Đừng đổi mã sau khi đã có người học. Tiến độ của họ lưu theo mã đó.

## Viết bài chấm

Hai ngôn ngữ dùng cùng một bộ hàm.

| Hàm | Việc |
| --- | --- |
| `expect(x).toBe(y)` | Bằng nhau, so được cả danh sách, mảng, từ điển |
| `expect(x).toBeCloseTo(y)` | Số thực gần bằng, lệch tối đa 0,005 |
| `expect(x).toContain(y)` | Chuỗi hoặc danh sách có chứa `y` |
| `run(a, b)` | Chạy lại cả chương trình, mỗi giá trị là một dòng nhập. Trả về những gì in ra, đã bỏ khoảng trắng ở cuối |
| `expectError(...)` | Mong đợi có lỗi được ném ra |
| `source` | Code của người học dạng chuỗi, để kiểm tra có dùng cú pháp nào đó không |

**Python**

```python
@test("Cộng hai số dương")
def _():
    expect(cong(1, 2)).toBe(3)

@test("In ra lời chào")
def _():
    expect(run("Lan")).toBe("Chào Lan!")

@test("Số âm thì báo lỗi")
def _():
    expectError(lambda: can_bac_hai(-1), ValueError, "âm")
```

Trong bài chấm Python còn có `output`, là những gì chương trình đã in ra khi chạy với `@@input`.

**Java**

```java
test("Cộng hai số dương", () -> {
    expect(Main.cong(1, 2)).toBe(3);
});
test("In ra lời chào", () -> {
    expect(run("Lan")).toBe("Chào Lan!");
});
test("Số âm thì báo lỗi", () -> {
    expectError(() -> Main.canBacHai(-1), "IllegalArgumentException");
});
```

Tên bài kiểm tra hiện cho người học thấy, nên hãy viết thành câu dễ hiểu. Đề bài phải nói rõ mọi thứ mà bài chấm kiểm tra: tên hàm, kiểu trả về, chữ in ra đúng từng ký tự.

## Trắc nghiệm

```text
@@quiz py-bien-quiz | Ôn tập: Biến
? Câu hỏi
- Đáp án sai
+ Đáp án đúng
- Đáp án sai
> Giải thích, hiện ra sau khi trả lời
```

Mỗi câu cần ít nhất ba đáp án, đúng một đáp án đúng, và có giải thích. Thứ tự đáp án được xáo trộn khi hiện ra.

## Thẻ phỏng vấn

```text
@@cards py-phong-van | Câu hỏi về Python
? List và tuple khác nhau thế nào?
= Câu trả lời, viết bằng Markdown, dài mấy dòng cũng được.
> Câu hỏi nối tiếp mà người phỏng vấn có thể hỏi
```

Người học tự trả lời trong đầu hoặc gõ ra, rồi lật thẻ và tự chấm. Mỗi bộ cần ít nhất ba thẻ. Câu hỏi nối tiếp không bắt buộc.

## Dự án nhiều bước

Chép `_mau-du-an.md`. Chương có phần `@@brief` là một dự án:

- Mỗi bài là một bước. Bước sau bỏ trống `@@starter` thì bắt đầu từ lời giải của bước trước. Người học đã nộp bước trước thì dùng code của chính họ.
- Bài chấm cộng dồn: bước sau chạy lại bài chấm của mọi bước trước. Vì vậy đừng để bước sau làm sai yêu cầu cũ.
- `@@solution` của mỗi bước phải là toàn bộ code tới lúc đó, không chỉ phần mới.

## Giới hạn cần biết

**Python**
- Có thư viện chuẩn, không có gói ngoài như numpy hay requests.
- Code chạy quá 3,5 giây bị coi là lặp vô hạn.

**Java**
- `try/catch` không bắt được `NullPointerException`, `ArrayIndexOutOfBoundsException` và `ClassCastException`. Gặp chúng thì chương trình dừng hẳn. Bài dạy về ngoại lệ nên dùng `Integer.parseInt("abc")`, chia cho 0, `list.get(9)`, hoặc tự `throw`.
- Lỗi lúc chạy chỉ có tên lỗi, không có số dòng. Lỗi biên dịch thì có.
- Chỉ có một phần thư viện chuẩn: `java.util`, stream, record, sealed và luồng cơ bản dùng được. Đọc file, mạng và cơ sở dữ liệu thì không nên dùng.
- Phương thức mà bài chấm gọi phải là `static`, hoặc gọi qua đối tượng tạo bằng `new`. Đừng để `private`.
- Biên dịch và chạy có tối đa 12 giây.

## Trước khi gửi

- `npm run check-lessons` báo "Tất cả đều ổn".
- Bạn đã tự làm thử bài trên web, kể cả nộp code sai để xem thông báo có dễ hiểu không.
- Bạn chỉ thay đổi file trong thư mục của mình.
