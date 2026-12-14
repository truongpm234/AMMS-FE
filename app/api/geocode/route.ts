import { NextRequest, NextResponse } from "next/server";

/**
 * app/api/geocode/route.ts — proxy server-side cho Nominatim (OpenStreetMap).
 *
 * VÌ SAO CẦN PROXY:
 *   Trước đây AddressMapPicker gọi thẳng
 *     https://nominatim.openstreetmap.org/search?...
 *   từ trình duyệt. Nominatim chặn/giới hạn request cross-origin từ browser
 *   (CORS + rate limit theo IP) nên fetch ném "TypeError: Failed to fetch"
 *   và người dùng thấy ô địa chỉ báo "Failed to fetch".
 *
 *   Gọi qua Route Handler này thì request đi từ server Next.js:
 *     - Không bị CORS (server-to-server).
 *     - Giữ được header User-Agent nhận diện ứng dụng (browser không cho set).
 *     - Cache 1 giờ ở tầng Next.js -> giảm tải Nominatim, tránh 429.
 *
 * QUY TẮC NOMINATIM (bắt buộc tuân thủ):
 *   - Tối đa 1 request/giây  -> phía client vẫn throttle 1s.
 *   - Phải có User-Agent / Referer nhận diện ứng dụng.
 *   - Không dùng cho khối lượng lớn (hàng loạt/geocode nền).
 *
 * Tham số:
 *   ?q=<từ khoá>            -> tìm kiếm (search)
 *   ?lat=<vĩ độ>&lon=<kinh độ> -> dịch ngược toạ độ thành địa chỉ (reverse)
 */

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";

/** User-Agent nhận diện ứng dụng — Nominatim yêu cầu có. */
const USER_AGENT = "AMMS-DaiPhucHai/1.0 (https://daiphuchaiamms.vercel.app)";

/** Giới hạn số kết quả trả về cho autocomplete. */
const MAX_RESULTS = 5;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const lat = searchParams.get("lat");
  const lon = searchParams.get("lon");

  const isReverse = lat !== null && lon !== null;

  // --- Validate đầu vào ---
  if (!isReverse && q.length < 3) {
    return NextResponse.json(
      { error: "Từ khoá tìm kiếm phải có ít nhất 3 ký tự." },
      { status: 400 }
    );
  }

  if (isReverse) {
    const latNum = Number(lat);
    const lonNum = Number(lon);
    if (
      !Number.isFinite(latNum) ||
      !Number.isFinite(lonNum) ||
      latNum < -90 ||
      latNum > 90 ||
      lonNum < -180 ||
      lonNum > 180
    ) {
      return NextResponse.json(
        { error: "Toạ độ không hợp lệ." },
        { status: 400 }
      );
    }
  }

  // --- Dựng URL Nominatim ---
  const target = new URL(
    isReverse ? `${NOMINATIM_BASE}/reverse` : `${NOMINATIM_BASE}/search`
  );
  target.searchParams.set("format", "json");
  target.searchParams.set("accept-language", "vi");

  if (isReverse) {
    target.searchParams.set("lat", String(lat));
    target.searchParams.set("lon", String(lon));
  } else {
    target.searchParams.set("q", q);
    target.searchParams.set("countrycodes", "vn");
    target.searchParams.set("limit", String(MAX_RESULTS));
  }

  try {
    const upstream = await fetch(target.toString(), {
      headers: {
        Accept: "application/json",
        "Accept-Language": "vi",
        "User-Agent": USER_AGENT,
      },
      // Cache 1 giờ: địa chỉ gần như không đổi, giảm hẳn số lần gọi Nominatim.
      next: { revalidate: 3600 },
    });

    if (!upstream.ok) {
      /*
       * 429 = vượt rate limit, 403 = bị chặn.
       * Trả nguyên status để client hiện thông báo phù hợp thay vì
       * "Failed to fetch" chung chung.
       */
      return NextResponse.json(
        {
          error:
            upstream.status === 429
              ? "Dịch vụ tìm địa chỉ đang bận, vui lòng thử lại sau giây lát."
              : `Dịch vụ tìm địa chỉ trả lỗi (HTTP ${upstream.status}).`,
        },
        { status: upstream.status }
      );
    }

    const data = await upstream.json();
    return NextResponse.json(data, {
      status: 200,
      headers: {
        // Cho phép trình duyệt cache thêm 10 phút.
        "Cache-Control": "public, max-age=600, stale-while-revalidate=3600",
      },
    });
  } catch (error) {
    console.error("[geocode] Nominatim request failed:", error);
    return NextResponse.json(
      { error: "Không kết nối được dịch vụ tìm địa chỉ. Vui lòng thử lại." },
      { status: 502 }
    );
  }
}
