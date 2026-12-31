@extends('emails.layout')

@section('title', 'Đặt lại mật khẩu')

@section('content')
  <h2 style="margin:0 0 12px;font-size:18px;color:#0b5132;">Yêu cầu đặt lại mật khẩu</h2>
  <p style="margin:0 0 12px;">Xin chào <strong>{{ $name }}</strong>,</p>
  <p style="margin:0 0 16px;">Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Hãy dùng mã OTP dưới đây hoặc nhấn vào nút để đặt mật khẩu mới.</p>

  <div style="background-color:#f2f8f3;border:1px dashed #168447;border-radius:8px;padding:16px;text-align:center;margin:16px 0;">
    <div style="font-size:12px;color:#424842;margin-bottom:4px;">Mã OTP khôi phục mật khẩu</div>
    <div style="font-size:28px;font-weight:700;letter-spacing:6px;color:#0b5132;font-family:'Courier New',monospace;">{{ $otp }}</div>
  </div>

  <table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0;">
    <tr>
      <td style="background-color:#168447;border-radius:8px;">
        <a href="{{ $resetUrl }}" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">
          Đặt lại mật khẩu
        </a>
      </td>
    </tr>
  </table>

  <p style="margin:0 0 8px;font-size:13px;color:#424842;">Mã và liên kết có hiệu lực trong <strong>{{ $ttlMinutes }} phút</strong>.</p>
  <p style="margin:0;font-size:12px;color:#424842;">Nếu bạn không yêu cầu thao tác này, hãy bỏ qua email để giữ an toàn cho tài khoản.</p>
@endsection
