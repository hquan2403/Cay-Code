@@unit py-mau-du-an | py-co-ban | Dự án thực tế | Tên dự án | python
@@summary
Sản phẩm là gì và dùng để làm gì.
@@brief
- Một tính năng của thành phẩm
- Có phần này thì chương thành dự án nhiều bước, và hiện ở trang Dự án
@@goals
- Điều người học luyện được
@@guide
- Mỗi bước viết tiếp trên code của bước trước.
@@project
Hướng mở rộng để người học tự làm.
@@docs
- Danh sách trong Python | https://docs.python.org/3/tutorial/datastructures.html

@@lesson py-mau-them | Bước 1: Thêm món | medium | 10
@@theory
Dữ liệu nằm trong một danh sách. Mỗi hàm làm một việc trên danh sách đó.
@@task
Viết hàm `them(gio, ten, gia)` thêm một từ điển có khóa `ten` và `gia` vào cuối danh sách `gio`.
@@starter
def them(gio, ten, gia):
    pass
@@solution
def them(gio, ten, gia):
    gio.append({"ten": ten, "gia": gia})
@@tests
@test("Thêm vào cuối")
def _():
    gio = [{"ten": "Bút", "gia": 5}]
    them(gio, "Vở", 10)
    expect(gio).toBe([{"ten": "Bút", "gia": 5}, {"ten": "Vở", "gia": 10}])
@@hints
- `gio.append(...)` thêm một phần tử vào cuối danh sách.

@@lesson py-mau-tong | Bước 2: Tính tổng | medium | 10
@@theory
Bước này không có phần starter, nên code khởi đầu là lời giải của bước 1, hoặc code người học đã nộp ở bước 1. Bài kiểm tra của bước 1 cũng tự chạy lại ở đây.
@@task
Viết thêm hàm `tong(gio)` trả về tổng giá. Giỏ rỗng thì trả về 0.
@@solution
def them(gio, ten, gia):
    gio.append({"ten": ten, "gia": gia})


def tong(gio):
    return sum(mon["gia"] for mon in gio)
@@tests
@test("Tổng giá")
def _():
    expect(tong([{"ten": "Bút", "gia": 5}, {"ten": "Vở", "gia": 10}])).toBe(15)

@test("Giỏ rỗng")
def _():
    expect(tong([])).toBe(0)
@@hints
- `sum(...)` cộng mọi giá trị và trả về 0 khi không có gì.
