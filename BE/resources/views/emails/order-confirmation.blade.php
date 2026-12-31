@extends('emails.layout')

@section('title', 'Xác nhận đơn hàng #' . $orderCode)

@section('content')
  <h2 style="margin:0 0 12px;font-size:18px;color:#0b5132;">Đặt hàng thành công #{{ $orderCode }}</h2>
  <p style="margin:0 0 12px;">Xin chào <strong>{{ $recipientName }}</strong>,</p>
  <p style="margin:0 0 16px;">Goodminton đã ghi nhận đơn hàng của bạn và sẽ sớm xác nhận.</p>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin:16px 0;font-size:13px;">
    <thead>
      <tr style="background-color:#edf2ea;">
        <th align="left" style="padding:8px 10px;border:1px solid #dfe4dc;">Sản phẩm</th>
        <th align="center" style="padding:8px 10px;border:1px solid #dfe4dc;">SL</th>
        <th align="right" style="padding:8px 10px;border:1px solid #dfe4dc;">Thành tiền</th>
      </tr>
    </thead>
    <tbody>
      @foreach ($items as $item)
        <tr>
          <td style="padding:8px 10px;border:1px solid #dfe4dc;">
            <strong>{{ $item['name'] }}</strong>
            @if (!empty($item['variant']))
              <div style="font-size:12px;color:#424842;">{{ $item['variant'] }}</div>
            @endif
          </td>
          <td align="center" style="padding:8px 10px;border:1px solid #dfe4dc;">{{ $item['quantity'] }}</td>
          <td align="right" style="padding:8px 10px;border:1px solid #dfe4dc;">{{ number_format($item['line_total'], 0, ',', '.') }}₫</td>
        </tr>
      @endforeach
    </tbody>
  </table>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;margin-bottom:16px;">
    <tr>
      <td style="padding:4px 0;color:#424842;">Tạm tính</td>
      <td align="right" style="padding:4px 0;">{{ number_format($subtotal, 0, ',', '.') }}₫</td>
    </tr>
    <tr>
      <td style="padding:4px 0;color:#424842;">Phí vận chuyển</td>
      <td align="right" style="padding:4px 0;">{{ number_format($shippingFee, 0, ',', '.') }}₫</td>
    </tr>
    @if ($discountAmount > 0)
      <tr>
        <td style="padding:4px 0;color:#168447;">Giảm giá</td>
        <td align="right" style="padding:4px 0;color:#168447;">-{{ number_format($discountAmount, 0, ',', '.') }}₫</td>
      </tr>
    @endif
    <tr>
      <td style="padding:8px 0 0;border-top:1px solid #dfe4dc;font-weight:700;font-size:15px;color:#0b5132;">Tổng thanh toán</td>
      <td align="right" style="padding:8px 0 0;border-top:1px solid #dfe4dc;font-weight:700;font-size:15px;color:#0b5132;">{{ number_format($totalAmount, 0, ',', '.') }}₫</td>
    </tr>
  </table>

  <div style="background-color:#f2f8f3;border-radius:8px;padding:12px 14px;font-size:13px;margin-bottom:16px;">
    <div><strong>Địa chỉ giao hàng:</strong> {{ $shippingAddress }}</div>
    @if (!empty($customerNote))
      <div style="margin-top:4px;"><strong>Ghi chú:</strong> {{ $customerNote }}</div>
    @endif
  </div>

  <table role="presentation" cellspacing="0" cellpadding="0">
    <tr>
      <td style="background-color:#168447;border-radius:8px;">
        <a href="{{ $orderUrl }}" style="display:inline-block;padding:10px 20px;font-size:13px;font-weight:700;color:#ffffff;text-decoration:none;">
          Xem đơn hàng
        </a>
      </td>
    </tr>
  </table>
@endsection
