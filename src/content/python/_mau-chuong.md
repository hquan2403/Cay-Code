@@unit py-mau | py-co-ban | Nền tảng | Tên chương | python
@@summary
Một hoặc hai câu nói chương này dạy gì và để làm gì.
@@goals
- Điều người học làm được sau chương này
- Mỗi dòng là một điều
@@guide
- Lời khuyên cách học chương này
@@project
Một việc nhỏ để người học tự làm thêm, không chấm.
@@docs
- Hướng dẫn chính thức của Python | https://docs.python.org/3/tutorial/

@@lesson py-mau-ham | Bài chấm giá trị trả về | easy | 5
@@theory
Phần lý thuyết viết bằng Markdown. Khối code có chữ `run` thì người học bấm chạy được ngay:

```python run
def chao(ten):
    return f"Chào {ten}!"

print(chao("Lan"))
```

`return` trả giá trị ra ngoài hàm, còn `print` chỉ in ra màn hình.
@@task
Viết hàm `cong(a, b)` trả về tổng của hai số.
@@starter
def cong(a, b):
    pass
@@solution
def cong(a, b):
    return a + b
@@tests
@test("Cộng hai số dương")
def _():
    expect(cong(1, 2)).toBe(3)

@test("Cộng số âm")
def _():
    expect(cong(-5, 2)).toBe(-3)
@@hints
- Gợi ý đầu chỉ hướng đi, gợi ý sau cụ thể hơn.
- Thay `pass` bằng một câu lệnh `return`.

@@lesson py-mau-nhap | Bài có input() và print() | medium | 8
@@theory
`input()` đọc một dòng người dùng gõ vào. Kết quả luôn là chuỗi, muốn tính toán thì phải đổi sang số:

```python
tuoi = int(input())
print(tuoi + 1)
```
@@task
Đọc một số nguyên `n`, in ra các số từ 1 đến `n`, mỗi số một dòng. Nếu `n` nhỏ hơn 1 thì in `Không có số nào`.
@@input
3
@@starter
n = int(input())
@@solution
n = int(input())
if n < 1:
    print("Không có số nào")
for i in range(1, n + 1):
    print(i)
@@tests
@test("n = 3")
def _():
    expect(run(3)).toBe("1\n2\n3")

@test("n = 1")
def _():
    expect(run(1)).toBe("1")

@test("n = 0")
def _():
    expect(run(0)).toBe("Không có số nào")
@@hints
- `range(1, n + 1)` cho các số từ 1 đến n.
- Kiểm tra trường hợp n nhỏ hơn 1 bằng `if` trước khi lặp.

@@quiz py-mau-quiz | Ôn tập
? Câu lệnh nào in chữ ra màn hình?
+ print("Chào")
- return "Chào"
- input("Chào") + 1
> Sau dấu lớn hơn là lời giải thích, hiện ra khi đã trả lời.
? `input()` trả về kiểu gì?
- int
+ str
- Tùy người dùng gõ gì
> Luôn là chuỗi, kể cả khi người dùng gõ toàn chữ số.
