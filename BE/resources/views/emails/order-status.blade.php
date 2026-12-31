@extends('emails.layout')

@section('title', 'Cập nhật đơn hàng #' . $orderCode)

@section('content')
  <h2 style="margin:0 0 12px;font-size:18px;color:#0b5132;">Cập nhật trạng thái đơn hàng #{{ $orderCode }}</h2>
  <p style="margin:0 0 12px;">Xin chào <strong>{{ $recipientName }}</strong>,</p>
  <p style="margin:0 0 16px;">Trạng thái đơn hàng của bạn vừa được cập nhật:</p>

  <div style="background-color:#f2f8f3;border-left:4px solid #168447;border-radius:6px;padding:12px 16px;margin:0 0 16px;font-size:14px;">
    @if (!empty($oldStatusLabel))
      <div style="color:#424842;">Trạng thái cũ: <strong>{{ $oldStatusLabel }}</strong></div>
    @endif
    <div style="color:#0b5132;margin-top:4px;">Trạng thái mới: <strong>{{ $newStatusLabel }}</strong></div>
    @if (!empty($carrier) || !empty($trackingCode))
      <div style="margin-top:8px;font-size:13px;color:#171d18;">
        Vận chuyển: <strong>{{ $carrier ?? 'Đang cập nhật' }}</strong>
        @if (!empty($trackingCode))
          · Mã vận đơn: <strong>{{ $trackingCode }}</strong>
        @endif
      </div>
    @endif
  </div>

  @if (!empty($note))
    <p style="margin:0 0 16px;font-size:13px;color:#424842;"><strong>Ghi chú:</strong> {{ $note }}</p>
  @endif

  <table role="presentation" cellspacing="0" cellpadding="0">
    <tr>
      <td style="background-color:#168447;border-radius:8px;">
        <a href="{{ $orderUrl }}" style="display:inline-block;padding:10px 20px;font-size:13px;font-weight:700;color:#ffffff;text-decoration:none;">
          Theo dõi đơn hàng
        </a>
      </td>
    </tr>
  </table>
@endsection
