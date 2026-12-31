@@unit jv-mau-du-an | jv-co-ban | Dự án thực tế | Tên dự án | java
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
- Dev.java: Collections | https://dev.java/learn/api/collections-framework/

@@lesson jv-mau-them | Bước 1: Thêm món | medium | 10
@@theory
Lớp `GioHang` giữ danh sách món và là nơi duy nhất được sửa danh sách đó.
@@task
Viết phương thức `them(String ten, int gia)` thêm món vào giỏ, và `soMon()` trả về số món.
@@starter
import java.util.ArrayList;
import java.util.List;

record Mon(String ten, int gia) {}

class GioHang {
    private final List<Mon> ds = new ArrayList<>();

    void them(String ten, int gia) {
    }

    int soMon() {
        return 0;
    }
}
@@solution
import java.util.ArrayList;
import java.util.List;

record Mon(String ten, int gia) {}

class GioHang {
    private final List<Mon> ds = new ArrayList<>();

    void them(String ten, int gia) {
        ds.add(new Mon(ten, gia));
    }

    int soMon() {
        return ds.size();
    }
}
@@tests
test("Thêm hai món", () -> {
    GioHang gio = new GioHang();
    gio.them("Bút", 5);
    gio.them("Vở", 10);
    expect(gio.soMon()).toBe(2);
});
@@hints
- `ds.add(...)` thêm một phần tử vào cuối danh sách.

@@lesson jv-mau-tong | Bước 2: Tính tổng | medium | 10
@@theory
Bước này không có phần starter, nên code khởi đầu là lời giải của bước 1, hoặc code người học đã nộp ở bước 1. Bài kiểm tra của bước 1 cũng tự chạy lại ở đây.
@@task
Viết thêm phương thức `tong()` trả về tổng giá. Giá âm thì `them` phải ném `IllegalArgumentException`.
@@solution
import java.util.ArrayList;
import java.util.List;

record Mon(String ten, int gia) {}

class GioHang {
    private final List<Mon> ds = new ArrayList<>();

    void them(String ten, int gia) {
        if (gia < 0) {
            throw new IllegalArgumentException("Giá không được âm");
        }
        ds.add(new Mon(ten, gia));
    }

    int soMon() {
        return ds.size();
    }

    int tong() {
        int t = 0;
        for (Mon m : ds) {
            t += m.gia();
        }
        return t;
    }
}
@@tests
test("Tổng giá", () -> {
    GioHang gio = new GioHang();
    gio.them("Bút", 5);
    gio.them("Vở", 10);
    expect(gio.tong()).toBe(15);
});
test("Giá âm thì báo lỗi", () -> {
    expectError(() -> new GioHang().them("Bút", -1), "IllegalArgumentException");
});
@@hints
- Lặp qua từng món và cộng dồn `m.gia()`.
- `throw new IllegalArgumentException("...")` ở đầu phương thức `them`.
