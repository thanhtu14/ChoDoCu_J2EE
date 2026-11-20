# Thiết lập thanh toán VNPay và MoMo

Backend tự nạp file `.env` ở thư mục gốc dự án (hoặc thư mục cha của working directory). Tạo từ `.env.example`, điền credentials sandbox rồi khởi động lại backend. File `.env` đã được Git ignore; không đưa secret vào `.env.example`, frontend hoặc commit.

## Cấu hình backend

Các cấu hình dưới đây được đọc từ biến môi trường. Dùng credentials sandbox khi phát triển và thay riêng bằng credentials production khi được cổng duyệt.

| Biến | Mô tả |
|---|---|
| `VNPAY_TMN_CODE` | Merchant/TMN code VNPay |
| `VNPAY_HASH_SECRET` | Khóa ký VNPay |
| `VNPAY_PAY_URL` | Mặc định URL thanh toán sandbox VNPay |
| `VNPAY_IPN_URL` | URL HTTPS công khai tới `/api/thanh-toan/callback/vnpay`; đăng ký URL này trong cấu hình IPN của merchant VNPay |
| `MOMO_PARTNER_CODE` | Partner code MoMo |
| `MOMO_ACCESS_KEY` | Access key MoMo |
| `MOMO_SECRET_KEY` | Secret key dùng ký MoMo |
| `MOMO_CREATE_URL` | Mặc định API tạo thanh toán sandbox MoMo |
| `MOMO_IPN_URL` | URL HTTPS công khai tới `/api/thanh-toan/callback/momo` |
| `PAYMENT_FRONTEND_RETURN_URL` | Trang frontend `/thanh-toan/ket-qua` |
| `PAYMENT_EXPIRY_SCAN_MS` | Chu kỳ tác vụ đánh dấu hóa đơn quá hạn; mặc định 30 giây |

Không đưa các khóa merchant vào frontend hoặc commit vào Git. Trong môi trường local, Vite proxy `/api` từ cổng 5173 sang backend cổng 8080, vì vậy có thể tunnel cổng frontend 5173 và dùng URL ngrok `/api/thanh-toan/callback/vnpay`; hoặc tunnel trực tiếp cổng backend 8080 với cùng đường dẫn. Cổng tunnel phải có backend hoạt động phía sau. VNPay IPN cần khai báo trong cấu hình merchant; chỉ thay biến `.env` không tự đăng ký URL với VNPay.

## Endpoint

- `POST /api/thanh-toan/mua-dich-vu` — tạo hóa đơn và trả `paymentUrl`.
- `POST /api/thanh-toan/{id}/bat-dau-tiep-tuc` — bắt đầu cửa sổ 5 phút khi người dùng quay lại website mà callback chưa xác nhận kết quả.
- `POST /api/thanh-toan/{id}/tiep-tuc` — tạo lại URL trong cửa sổ tiếp tục 5 phút.
- `DELETE /api/thanh-toan/{id}` — đánh dấu hủy là `ThatBai`, không xóa vật lý.
- `GET /api/thanh-toan/{id}/trang-thai` — tra trạng thái; cũng đánh dấu thất bại nếu đã quá hạn.
- `GET /api/thanh-toan/dang-cho` và `GET /api/thanh-toan/lich-su` — danh sách hóa đơn của người dùng hiện tại.
- `GET /api/thanh-toan/callback/vnpay` — VNPay IPN.
- `POST /api/thanh-toan/callback/momo` — MoMo IPN.

Return URL chỉ mở trang kết quả cho người dùng. Trạng thái cuối cùng được xác nhận từ IPN sau khi backend kiểm tra chữ ký, merchant, mã đơn và số tiền. Hạn thanh toán một lượt trên VNPay là 15 phút; cửa sổ 5 phút để tiếp tục trên website chỉ bắt đầu khi người dùng quay lại mà hóa đơn vẫn chưa được IPN xác nhận.


### Cần khởi chạy ngrok với port backend 8080 ( ngrok http 8080 ) 
