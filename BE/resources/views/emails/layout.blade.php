<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>@yield('title', 'Goodminton Store')</title>
</head>
<body style="margin:0;padding:0;background-color:#f2f8f3;font-family:Arial,Helvetica,sans-serif;color:#171d18;line-height:1.5;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f2f8f3;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border:1px solid #c3c8c0;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#0b5132;padding:20px 24px;">
              <div style="font-size:20px;font-weight:700;color:#ffffff;letter-spacing:0.3px;">Goodminton</div>
              <div style="font-size:12px;color:#c3ffce;margin-top:2px;">Badminton Store — Thiết bị cầu lông chính hãng</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;font-size:14px;color:#171d18;">
              @yield('content')
            </td>
          </tr>
          <tr>
            <td style="background-color:#f5fff3;border-top:1px solid #dfe4dc;padding:16px 24px;font-size:12px;color:#424842;text-align:center;">
              Email tự động từ <strong>Goodminton Store</strong>. Vui lòng không trả lời trực tiếp email này.<br>
              Hotline: 19000311 · Đà Nẵng
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
