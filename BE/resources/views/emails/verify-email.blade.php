@extends('emails.layout')

@section('title', 'Xác nhận email tài khoản')

@section('content')
  <h2 style="margin:0 0 12px;font-size:18px;color:#0b5132;">Xác nhận địa chỉ email</h2>
  <p style="margin:0 0 12px;">Xin chào <strong>{{ $name }}</strong>,</p>
  <p style="margin:0 0 16px;">Cảm ơn bạn đã đăng ký tài khoản tại Goodminton. Vui lòng nhấn nút bên dưới để xác nhận địa chỉ email của bạn.</p>

  <table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0;">
    <tr>
      <td style="background-color:#168447;border-radius:8px;">
        <a href="{{ $verifyUrl }}" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">
          Xác nhận email
        </a>
      </td>
    </tr>
  </table>

  <p style="margin:0 0 8px;font-size:13px;color:#424842;">Liên kết có hiệu lực trong <strong>{{ $ttlHours }} giờ</strong>.</p>
  <p style="margin:0 0 8px;font-size:12px;color:#424842;word-break:break-all;">
    Nếu nút không hoạt động, hãy dán liên kết sau vào trình duyệt:<br>
    <a href="{{ $verifyUrl }}" style="color:#168447;">{{ $verifyUrl }}</a>
  </p>
@endsection
