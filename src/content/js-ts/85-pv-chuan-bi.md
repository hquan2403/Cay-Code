@@unit pv-1 | phong-van | Chuẩn bị | Trước buổi phỏng vấn | js
@@summary
Nhiều người trượt không phải vì thiếu kiến thức, mà vì trả lời lan man hoặc không kể được mình đã làm gì. Phần này luyện được, và luyện nhanh hơn thuật toán.
@@goals
- Biết quy trình phỏng vấn hiện nay gồm những vòng nào
- Kể chuyện dự án gọn trong hai phút, có số liệu
- Trả lời các câu về xung đột, thất bại, lương
@@guide
- Trả lời thành tiếng, đừng chỉ nghĩ trong đầu. Ghi âm lại và nghe một lần, bạn sẽ thấy ngay chỗ lan man.
- Chuẩn bị sẵn 5 câu chuyện thật. Chúng dùng được cho hầu hết câu hỏi hành vi.
- Câu trả lời mẫu ở đây là khung, không phải kịch bản. Hãy thay bằng chuyện của bạn.
@@project
Viết ra 5 câu chuyện theo khung STAR: một lần khó nhất, một lần sai, một lần bất đồng, một lần giúp người khác, một thứ bạn tự hào.
@@docs
- Tech Interview Handbook: Behavioral | https://www.techinterviewhandbook.org/behavioral-interview/
- GreatFrontEnd: Interviews | https://www.greatfrontend.com/interviews/get-started

@@cards pv-hanh-vi | Câu hỏi về bạn
? Em giới thiệu về bản thân đi.
= Dưới **90 giây**, theo ba ý: hiện tại, quá khứ liên quan, và vì sao ở đây.

- **Hiện tại**: "Em là lập trình viên web, hai năm nay em làm React và Node ở..."
- **Điểm nổi bật**: một thành tích có số. "Em vừa rút thời gian tải trang chủ từ 4 giây xuống 1,5 giây"
- **Vì sao ở đây**: nối thẳng tới vị trí này

Đừng kể lại CV theo thứ tự thời gian. Chưa đi làm thì kể **một dự án** bạn làm tới nơi tới chốn.
> Dự án đó em làm mấy người, phần của em là gì?
> Vì sao em muốn rời chỗ cũ?
? Kể về một dự án em tâm đắc nhất.
= Dùng khung **STAR**, dành phần lớn thời gian cho Action:

- **Situation**: bối cảnh, một hai câu
- **Task**: em chịu trách nhiệm gì
- **Action**: em đã **chọn** gì và **vì sao**, đã cân nhắc cách nào khác
- **Result**: kết quả có số, và điều em sẽ làm khác nếu làm lại

Dùng "em", không dùng "bọn em", khi nói về việc mình làm. Người hỏi cần biết **bạn** đã làm gì.

Chuẩn bị vẽ được sơ đồ kiến trúc của dự án đó. Câu tiếp theo gần như chắc chắn đi sâu vào kỹ thuật.
> Phần nào khó nhất?
> Nếu số người dùng tăng 100 lần thì chỗ nào hỏng trước?
? Kể về một lần em làm sai và hậu quả là gì.
= Người hỏi xem bạn có **trung thực** và có **học được** không. Chọn một lỗi thật, có hậu quả vừa phải.

1. Chuyện gì xảy ra, em sai ở đâu, nói thẳng
2. Em xử lý ngay thế nào, báo cho ai
3. Em đã đổi **quy trình** gì để không lặp lại

Ví dụ: "Em chạy migration xóa cột khi bản cũ vẫn đang chạy, API lỗi 12 phút. Em lùi bản ngay và báo cả nhóm. Từ đó nhóm em tách migration làm hai lần deploy và thêm bước kiểm tra trong CI."

Tránh: "Em quá cầu toàn", hoặc đổ cho người khác.
> Người quản lý phản ứng ra sao?
? Em và đồng nghiệp bất đồng về kỹ thuật thì sao?
= Kể một lần thật, theo mạch: **hiểu lý do của họ trước**, đưa về **tiêu chí chung**, dùng **dữ liệu**, rồi **theo quyết định cuối** dù là của ai.

"Bạn em muốn dùng GraphQL, em muốn REST. Em hỏi thì biết bạn lo chuyện gọi nhiều API trên mobile. Hai đứa đo thử thì ba màn hình chính chỉ cần gộp hai endpoint. Nhóm chọn REST và ghi lại lý do."

Điểm cộng lớn: kể một lần **bạn đổi ý** vì người kia đúng.
> Nếu sếp quyết theo cách em cho là sai thì sao?
? Điểm yếu của em là gì?
= Chọn một điểm **thật**, không phải thứ cốt lõi của công việc, và nói rõ **đang sửa thế nào**.

"Em hay ôm việc khó một mình quá lâu. Giờ em tự đặt mốc: kẹt quá 45 phút thì viết ra những gì đã thử rồi hỏi."

Cách làm cụ thể mới là phần được chấm điểm.
> Gần đây nhất em kẹt chuyện gì?
? Mức lương mong muốn của em?
= Tìm hiểu mức thị trường **trước** buổi phỏng vấn, qua báo cáo lương của ITviec hoặc TopDev và người quen.

- Còn sớm: "Em muốn hiểu rõ phạm vi công việc hơn. Bên mình có khung cho vị trí này không ạ?"
- Bị hỏi tiếp thì đưa **một khoảng**, mức thấp nhất là mức bạn thật sự chấp nhận
- Hỏi cả gói: thưởng, thử việc bao nhiêu phần trăm, bảo hiểm đóng trên mức nào, có kỳ xét tăng lương không

Đừng nói dối mức lương cũ. Bạn có thể lịch sự không trả lời.
> Nếu bên anh trả thấp hơn mức đó 15% thì sao?
? Em có câu hỏi gì cho bên anh không?
= Luôn có. Không hỏi gì là một điểm trừ. Vài câu hay:

- "Một tuần làm việc của nhóm diễn ra thế nào, từ lúc có yêu cầu tới lúc lên production?"
- "Người mới vào thường gặp khó ở đâu trong ba tháng đầu?"
- "Khó khăn kỹ thuật lớn nhất của nhóm hiện giờ là gì?"
- "Nhóm mình dùng công cụ AI thế nào, code AI viết được review ra sao?"

Câu trả lời cũng cho bạn biết **có nên vào đây không**. Bạn cũng đang chọn họ.

@@quiz pv-1-quiz | Quy trình phỏng vấn 2026
? Người phỏng vấn đưa đề còn mơ hồ: "Làm một cái giỏ hàng". Việc đầu tiên nên làm?
- Viết code ngay để kịp giờ
+ Hỏi lại phạm vi: tính năng nào bắt buộc, dữ liệu từ đâu, có cần lưu lại không
- Xin đổi đề khác
> Đề mơ hồ thường là cố ý. Cách bạn làm rõ yêu cầu cũng được chấm.
? Bạn không biết câu trả lời. Cách nào tốt nhất?
+ Nói thẳng là chưa dùng, rồi suy luận từ thứ gần nhất mình biết
- Đoán đại và nói thật tự tin
- Im lặng
> Người hỏi kinh nghiệm nhận ra ngay khi bạn bịa. Cách suy luận khi không biết là thông tin họ cần.
? Nhà tuyển dụng nói có vòng coding cùng AI. Bạn nên hỏi gì trước buổi đó?
- "AI có viết hết giúp em không?"
+ "Phần nào được dùng AI, dùng công cụ nào, và bên mình chấm những tiêu chí gì?"
- Không cần hỏi, cứ tới rồi biết
> Quy định khác nhau giữa các công ty, thậm chí giữa các phần của cùng một buổi.
? Trong khung STAR, phần nào nên chiếm nhiều thời gian nhất?
- Situation
+ Action
- Result
> Đó là phần cho thấy cách bạn nghĩ và chọn. Bối cảnh chỉ cần đủ hiểu.
? Bài tập về nhà ghi "khoảng 4 giờ". Bạn nên nộp gì?
- Bản làm trong 40 giờ, thêm mọi tính năng
- Bản chạy được, không kèm gì
+ Bản gọn chạy được, có vài test, và README ghi rõ đánh đổi cùng những gì sẽ làm tiếp
> README là nơi cho thấy bạn biết ưu tiên. Vòng sau họ thường hỏi dựa trên chính nó.
