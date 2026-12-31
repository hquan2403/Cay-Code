@@unit jv-mau | jv-co-ban | Nền tảng | Tên chương | java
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
- Dev.java: Học Java | https://dev.java/learn/

@@lesson jv-mau-ham | Bài chấm giá trị trả về | easy | 5
@@theory
Phần lý thuyết viết bằng Markdown. Khối code có chữ `run` thì người học bấm chạy được ngay:

```java run
public class Main {
    static String chao(String ten) {
        return "Chào " + ten + "!";
    }

    public static void main(String[] args) {
        System.out.println(chao("Lan"));
    }
}
```

`return` trả giá trị ra ngoài phương thức, còn `System.out.println` chỉ in ra màn hình.
@@task
Viết phương thức `cong(int a, int b)` trả về tổng của hai số.
@@starter
public class Main {
    static int cong(int a, int b) {
        return 0;
    }

    public static void main(String[] args) {
        System.out.println(cong(1, 2));
    }
}
@@solution
public class Main {
    static int cong(int a, int b) {
        return a + b;
    }

    public static void main(String[] args) {
        System.out.println(cong(1, 2));
    }
}
@@tests
test("Cộng hai số dương", () -> {
    expect(Main.cong(1, 2)).toBe(3);
});
test("Cộng số âm", () -> {
    expect(Main.cong(-5, 2)).toBe(-3);
});
@@hints
- Gợi ý đầu chỉ hướng đi, gợi ý sau cụ thể hơn.
- Thay số 0 sau `return` bằng phép cộng.

@@lesson jv-mau-nhap | Bài có Scanner và println | medium | 8
@@theory
`Scanner` đọc dữ liệu người dùng gõ vào:

```java
Scanner sc = new Scanner(System.in);
int tuoi = sc.nextInt();
```
@@task
Đọc một số nguyên `n`, in ra các số từ 1 đến `n`, mỗi số một dòng. Nếu `n` nhỏ hơn 1 thì in `Không có số nào`.
@@input
3
@@starter
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
    }
}
@@solution
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        if (n < 1) {
            System.out.println("Không có số nào");
        }
        for (int i = 1; i <= n; i++) {
            System.out.println(i);
        }
    }
}
@@tests
test("n = 3", () -> {
    expect(run(3)).toBe("1\n2\n3");
});
test("n = 1", () -> {
    expect(run(1)).toBe("1");
});
test("n = 0", () -> {
    expect(run(0)).toBe("Không có số nào");
});
@@hints
- Vòng lặp `for` chạy từ 1 và dừng khi `i` lớn hơn `n`.
- Kiểm tra trường hợp n nhỏ hơn 1 bằng `if` trước khi lặp.

@@quiz jv-mau-quiz | Ôn tập
? Câu lệnh nào in chữ ra màn hình?
+ System.out.println("Chào");
- return "Chào";
- String s = "Chào";
> Sau dấu lớn hơn là lời giải thích, hiện ra khi đã trả lời.
? Chương trình Java bắt đầu chạy từ đâu?
- Dòng đầu tiên của file
+ Phương thức main
- Phương thức viết sau cùng
> Java tìm phương thức main rồi chạy từ đó, không phụ thuộc vị trí trong file.
