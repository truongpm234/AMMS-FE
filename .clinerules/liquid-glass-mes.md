---
name: liquid-glass-mes
description: Rule chỉnh toàn bộ giao diện AMMS-FE sang phong cách Liquid Glass (iOS 26/27) nhưng tối ưu cho phần mềm MES. Dùng khi đổi theme, restyle layout, sidebar, header, footer, card, table, modal, form, màu sắc, hoặc khi thêm component UI mới.
version: 1
alwaysApply: false
---

# Liquid Glass cho AMMS-FE

Rule cho agent khi restyle UI. Đọc hết trước khi sửa file `.tsx` hoặc CSS đầu tiên.

## 0. Nguyên tắc gốc

Liquid Glass = **bề mặt thuỷ tinh bán trong suốt, làm mờ hậu cảnh phía sau, có viền sáng
mé trên và đổ bóng mềm**. Nó đẹp vì tương phản với nội dung động phía sau.

**Nhưng đây là MES, không phải app giải trí.** Ba khác biệt bắt buộc so với iOS:

| iOS | MES (dự án này) |
|---|---|
| Glass đậm, nhiều lớp, nhiều animation | Glass **nhẹ, mỏng**, chỉ ở tầng điều hướng |
| Chữ trắng trên nền mờ | **Chữ đậm, tương phản ≥ 4.5:1** — nhân viên đọc số liệu 8 tiếng/ngày |
| Màu là điểm nhấn | **Màu = ngữ nghĩa trạng thái** (đỏ = lỗi, vàng = chờ, xanh = xong). Không tô màu tuỳ hứng |
| Nội dung nổi trên nền ảnh | Nội dung trên **bảng biểu dày đặc** — glass ở đây phải nhường chỗ cho dữ liệu |

**Câu thần chú:** glass ở **khung**, phẳng ở **dữ liệu**.

Nếu phải chọn giữa "glass đẹp" và "đọc được số liệu" → luôn chọn đọc được.

## 1. Bản đồ file

| Tầng | File | Được sửa glass? |
|---|---|---|
| Token màu, biến CSS | `app/globals.css` | **CÓ** — nơi duy nhất khai báo |
| Sidebar | `components/sidebar/Sidebar.tsx`, `components/OverviewSidebar/OverviewSidebar.tsx` | **CÓ** |
| Header | `components/Header/Header.tsx`, `RoleHeader.tsx`, `HeaderSearch.tsx` | **CÓ** |
| Footer | `components/Footer/Footer.tsx`, `components/Navigation/Navigation.tsx` | **CÓ** |
| Thông báo | `components/notifications/NotificationPanel.tsx` | **CÓ** |
| Input floating | `components/Input/Floating*.tsx` | **CÓ** |
| Landing page | `app/(overview)/page.tsx`, `about`, `products` | **CÓ** — nơi được phép đậm glass nhất |
| Trang nghiệp vụ | `app/admin/**`, `app/warehouse/**`, `app/manager/**`, `app/consultant/**`, `app/productions-manager/**`, `app/staff/**`, `app/general-manager/**` | **CHỈ container/header** — nội dung giữ phẳng |
| Trang thanh toán/email | `app/payment*/**`, `payment-success`, `consultant/delivery/detail/[id]/page.tsx` (EmailPreview) | **KHÔNG** — xem mục 9 |


## 2. Token màu — nguồn sự thật duy nhất

Toàn bộ màu khai **chỉ** trong `app/globals.css`. Không sửa token hiện có (129 file `.tsx`
đang phụ thuộc), **chỉ thêm biến mới**.

### 2.1 Giữ nguyên, không đổi

```css
--color-primary: #0C3C8B;        /* Navy thương hiệu — header/sidebar bg */
--color-primary-light: #608BC1;
--color-primary-dark: #082F6B;
--color-secondary: #334155;
--color-accent: #EEBC21;         /* Vàng Đại Phúc Hải — CTA chính */
--color-success: #10b981;
--color-danger: #ef4444;
--background: #ffffff;
--foreground: #0f172a;
--color-surface: #f8fafc;
--color-border: #e2e8f0;
```

### 2.2 Biến glass — thêm mới vào `:root`

```css
/* ---- Liquid Glass layer ---- */
--glass-blur: 20px;              /* mặc định; 12px cho dense, 28px cho landing */
--glass-bg: rgba(255, 255, 255, 0.72);
--glass-bg-strong: rgba(255, 255, 255, 0.86);   /* nơi cần đọc chữ nhiều */
--glass-border: rgba(255, 255, 255, 0.55);      /* viền sáng mé trên */
--glass-border-outer: rgba(15, 23, 42, 0.08);   /* viền tối mảnh bao ngoài */
--glass-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.9);
--glass-shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.06);
--glass-shadow-md: 0 2px 6px rgba(15, 23, 42, 0.06), 0 12px 32px rgba(15, 23, 42, 0.10);
--glass-shadow-lg: 0 4px 12px rgba(15, 23, 42, 0.08), 0 24px 64px rgba(15, 23, 42, 0.14);
--glass-radius: 16px;
--glass-radius-lg: 22px;
--ease-glass: cubic-bezier(0.22, 1, 0.36, 1);

/* Nền gradient nhẹ để glass có thứ để "làm mờ" */
--app-canvas:
  radial-gradient(1200px 600px at 10% -10%, rgba(96, 139, 193, 0.18), transparent 60%),
  radial-gradient(900px 500px at 100% 0%, rgba(238, 188, 33, 0.12), transparent 55%),
  radial-gradient(800px 600px at 50% 110%, rgba(12, 60, 139, 0.10), transparent 60%),
  #f6f8fb;
```

### 2.3 Bảng tra màu ngữ nghĩa (bắt buộc cho MES)

Trạng thái nghiệp vụ **không** đổi theo theme. Chỉ dùng đúng các cặp này:

| Trạng thái | Chữ | Nền | Dùng ở |
|---|---|---|---|
| Chờ xử lý / pending | `--color-accent-dark` | `rgba(238,188,33,0.14)` | Tag, badge, row highlight |
| Đang làm / in-progress | `#3b82f6` | `rgba(59,130,246,0.12)` | Tag trạng thái sản xuất |
| Hoàn thành / success | `--color-success-dark` | `rgba(16,185,129,0.12)` | Tag done |
| Lỗi / thất bại | `--color-danger-dark` | `rgba(239,68,68,0.12)` | Lỗi form, toast |
| Đã huỷ / vô hiệu | `#64748b` | `rgba(100,116,139,0.10)` | Tag cancelled |

## 3. Utility class glass

Thêm vào cuối `app/globals.css`. Đây là **API dùng chung** — component chỉ gọi class,
không tự viết `backdrop-filter` rải rác.

```css
.glass {
  background: var(--glass-bg);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(160%);
  backdrop-filter: blur(var(--glass-blur)) saturate(160%);
  border: 1px solid rgba(255, 255, 255, 0.45);
  box-shadow: var(--glass-highlight), var(--glass-shadow-md),
              0 0 0 1px var(--glass-border-outer);
  border-radius: var(--glass-radius);
}

/* Dùng cho sidebar/header nổi hẳn lên trên nội dung */
.glass-strong {
  background: var(--glass-bg-strong);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);
}

/* Panel trên nền tối (sidebar navy) — glass "tối"
   alpha 0.88 (không phải 0.62): sidebar nằm trên app-canvas SÁNG, 0.62 chỉ đạt
   ~4.0:1 với chữ trắng. 0.88 → 11.5:1. Xem mục 14. */
.glass-dark {
  background: rgba(8, 31, 71, 0.88);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(150%);
  backdrop-filter: blur(var(--glass-blur)) saturate(150%);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16),
              0 8px 32px rgba(2, 8, 23, 0.32);
}

/* Nền toàn app — mọi trang nội bộ dùng */
.app-canvas {
  background: var(--app-canvas);
  background-attachment: fixed;
  min-height: 100dvh;
}

/* Bề mặt dữ liệu: phẳng, gần đục — table, form, danh sách */
.surface-flat {
  background: #ffffff;
  border: 1px solid var(--color-border);
  border-radius: var(--glass-radius);
  box-shadow: var(--glass-shadow-sm);
}

/* Viền sáng mé trên — dùng cho card nổi (cần position: relative) */
.glass-edge::before {
  content: "";
  position: absolute;
  inset: 0 0 auto 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,.95), transparent);
  border-radius: inherit;
  pointer-events: none;
}
```

## 4. Sidebar — glass dark

`components/sidebar/Sidebar.tsx`. Nền navy + glass tối, giữ nguyên logic collapse hiện có
(`--sidebar-width`, `w-72` / `5rem`).

**Được sửa:** class nền container, item active, hover.
**Không được sửa:** `useEffect` set `--sidebar-width`, logic `activeItem`, props interface.
**Không được đổi** `width = "w-72"` mặc định — `.ml-72` trong `globals.css` phụ thuộc.

| Phần tử | Style |
|---|---|
| Container | `glass-dark` + `border-r border-white/10` |
| Item thường | `text-white/70`, hover `bg-white/8` |
| **Item active** | `bg-white/14` + `border-l-2 border-[--color-accent]` + `text-white font-semibold` |
| Icon | size 18–20, màu theo text |
| Logo/brand | giữ nguyên, không glass |
| Nút collapse | `glass-dark` tròn, cố định mé phải |

## 5. Header — glass strong, dính trên

`components/Header/Header.tsx`, `RoleHeader.tsx`.

```tsx
// container
"sticky top-0 z-40 glass glass-strong rounded-none border-x-0 border-t-0"
```

| Phần tử | Style |
|---|---|
| Container | dính trên, blur 24px, viền dưới `1px rgba(255,255,255,.45)` |
| Search | `surface-flat` lõm, radius 12px, focus ring `--color-primary` 2px |
| Notification bell | `glass` tròn 40px |
| Avatar/menu user | `glass` pill, bóng `--glass-shadow-sm` |
| Đổ bóng khi scroll | thêm `--glass-shadow-md` — cần `useEffect` scroll listener, **chỉ 1 lần** ở `RoleHeader` |

## 6. Footer

`components/Footer/Footer.tsx` — glass nhẹ, nền sáng, không đè nội dung.

```tsx
"glass rounded-none border-x-0 border-b-0 mt-auto"
```

Footer landing page (`app/(overview)`) được đậm hơn: `glass` + `--glass-shadow-lg`.


## 7. Nội dung trang nghiệp vụ — phẳng, không glass

**Rule cứng:** bảng dữ liệu, form, danh sách **không** dùng `backdrop-filter`.

Lý do kỹ thuật: `backdrop-filter` tạo stacking context + compositing layer. Với `<Table>`
50 dòng mà mỗi row glass → scroll giật, GPU tải nặng, và **chữ nhoè trên nền hoa văn**.

| Thành phần | Style |
|---|---|
| Page wrapper | `app-canvas` |
| Page title block | trong suốt, chỉ typography |
| Filter bar / toolbar | `glass` — đây là **tầng điều khiển**, được phép |
| `<Table>` | `surface-flat`; header row `#f8fafc`; row hover `rgba(12,60,139,0.03)` |
| `<Card>` thống kê | `glass` + `glass-edge`, số liệu `text-3xl font-bold tabular-nums` |
| `<Form>` | `surface-flat`, label `text-sm font-medium text-slate-700` |
| `<Input>` / `<Select>` | `surface-flat` lõm, radius 10px, focus `--color-primary` |
| `<Modal>` | `glass glass-strong` + `--glass-shadow-lg`, overlay `rgba(15,23,42,.4)` + `backdrop-blur-sm` |
| `<Drawer>` | `glass-strong` |
| `<Pagination>` | phẳng, không glass |
| `<Tag>` | nền ngữ nghĩa mục 2.3, không glass |

## 8. Animation — tiết chế

MES dùng 8 tiếng liên tục; animation thừa gây mỏi mắt.

| Được | Không được |
|---|---|
| `transition` 150–200ms cho hover/focus | Animation lặp vô hạn (trừ loading spin) |
| `--ease-glass` cho modal/drawer mở | Parallax, bounce, spring quá đà |
| Fade + scale 0.98→1 cho modal (180ms) | Blur chuyển động liên tục |
| `prefers-reduced-motion` → tắt hết | Motion trên row table |

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
  .glass, .glass-strong {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    background: var(--glass-bg-strong);
  }
  /* .glass-dark KHÔNG đổi sang nền sáng — chữ bên trong là trắng */
  .glass-dark {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    background: #0b1f3f;
  }
}
```

## 9. Vùng cấm tuyệt đối

| File | Vì sao |
|---|---|
| `app/consultant/delivery/detail/[id]/page.tsx` → `EmailPreview` | Render HTML email. Email client **không hỗ trợ** `backdrop-filter`, `var()`, `border-radius` phức tạp → phải giữ inline style hex |
| `app/payment/[id]/page.tsx` | Trang khách quét QR trả tiền — cần tương phản cao, glass làm mờ QR |
| `app/payment-result`, `payment-success/[id]`, `payment-cancel` | Khách đang lo lắng về tiền; UI phải rõ ràng tuyệt đối |
| `app/(overview)/reject-deal`, `deal-invalid` | Trạng thái lỗi cọc — không trang trí |
| `next.config.ts` | `images.remotePatterns` — không liên quan style |

## 10. Thứ tự thi công (bắt buộc)

Không nhảy bước; mỗi bước chạy `npx tsc --noEmit` + `npm run build` trước khi sang bước sau.

| # | Việc | File | Kiểm chứng |
|---|---|---|---|
| 1 | Thêm biến glass + utility vào `:root` | `app/globals.css` | Build OK, **UI chưa đổi** |
| 2 | Áp `app-canvas` cho layout nội bộ | layout của từng role | Nền gradient hiện |
| 3 | Sidebar glass-dark | `sidebar/Sidebar.tsx`, `OverviewSidebar` | Collapse vẫn chạy, active item đúng |
| 4 | Header glass-strong | `Header/*` | Sticky + scroll shadow |
| 5 | Footer glass | `Footer`, `Navigation` | Không đè nội dung |
| 6 | Table/form/modal → `surface-flat` | trang nghiệp vụ | Scroll 50 dòng không giật |
| 7 | Card thống kê → `glass` | `admin/statistics`, dashboards | Số liệu đọc rõ |
| 8 | Landing page đậm glass | `app/(overview)/page.tsx` | Ảnh/khối nổi đẹp |

## 11. Checklist trước khi commit

- [ ] Màu mới **chỉ** khai trong `globals.css`, không hex rải rác trong `.tsx`
      (hiện có 13 chỗ `#64748b`, 11 chỗ `#3b82f6` — **không thêm chỗ mới**)
- [ ] Không `backdrop-filter` trên row table / input / form
- [ ] Tương phản chữ ≥ 4.5:1 (kiểm bằng DevTools contrast checker)
- [ ] Đã test `prefers-reduced-motion: reduce`
- [ ] Đã test scroll bảng ≥ 50 dòng — không giật
- [ ] Đã test trên màn 1366×768 (độ phân giải phổ biến ở xưởng)
- [ ] QR trong `/payment/[id]` vẫn quét được
- [ ] Không sửa: `--sidebar-width` logic, `.ml-72`, `ConfigProvider` token hiện có
- [ ] `npx tsc --noEmit` → 0
- [ ] `npm run build` → OK
- [ ] `npx eslint <file đã sửa>` → 0 error mới


## 12. antd — cách override đúng

antd v6 dùng CSS-in-JS. **Không** ghi đè bằng selector `.ant-*` toàn cục (dễ vỡ khi
antd nâng version, specificity khó kiểm soát).

Ưu tiên theo thứ tự:

1. **`ConfigProvider` theme token** — cho màu, radius, font
2. **`className` prop** của component — cho glass/surface
3. **`styles` / `classNames` prop** — v6 hỗ trợ cho Table/Modal/Select
4. `:where(.ant-xxx)` trong `globals.css` — **chỉ khi** 1–3 không làm được

```tsx
<ConfigProvider theme={{
  token: {
    colorPrimary: "#0C3C8B",
    borderRadius: 12,
    fontFamily: "var(--font-inter), system-ui, sans-serif",
  },
  components: {
    Table: { headerBg: "#f8fafc", headerColor: "#334155", rowHoverBg: "rgba(12,60,139,0.03)" },
    Modal: { contentBg: "transparent", headerBg: "transparent" },  // để .glass tự lo nền
    Card:  { bodyPadding: 20 },
  },
}}>
```

`Modal` cần `contentBg: transparent` thì `.glass` mới có tác dụng — nếu không antd phủ
nền trắng đè lên.

## 13. Accessibility — không thương lượng

| Yêu cầu | Giá trị |
|---|---|
| Tương phản chữ thường | ≥ 4.5:1 |
| Tương phản chữ lớn (≥18px bold) | ≥ 3:1 |
| Focus ring | **luôn hiện**, 2px `--color-primary`, offset 2px — không `outline: none` |
| Vùng bấm | ≥ 40×40px (công nhân đeo găng tay, dùng tablet) |
| Không truyền tải nghĩa **chỉ** bằng màu | Luôn kèm icon hoặc text (tag trạng thái có chữ) |

```css
:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
  border-radius: 6px;
}
```

## 14. Tránh những lỗi này

| Lỗi | Hậu quả |
|---|---|
| `backdrop-filter` trên container `overflow: hidden` | Glass không hiển thị, trông như nền trắng |
| Glass lồng glass 3+ lớp | Mờ dần, chữ không đọc được, GPU quá tải |
| `backdrop-filter` trên element có `transform` animation | Giật, repaint mỗi frame |
| Đặt `opacity` lên container glass | Blur mất tác dụng |
| `position: fixed` + `backdrop-filter` trên Safari | Lỗi render — test kỹ, hoặc dùng `sticky` |
| Nền trắng phẳng sau glass | Glass vô nghĩa (không có gì để làm mờ) → phải có `app-canvas` |
| Đổi `--color-primary` | 129 file phụ thuộc → loạn màu |
| Hex mới trong `.tsx` | Phá vỡ hệ token, khó đổi theme sau này |
| Quên `-webkit-backdrop-filter` | Safari/iOS không có hiệu ứng |
| **Đặt `backdrop-filter` TRƯỚC `-webkit-backdrop-filter`** | Lightning CSS (Turbopack + `next build`) gộp 2 khai báo và **giữ cái sau cùng** → output chỉ còn `-webkit-`, mà Chrome/Edge hiện đại **không hỗ trợ** → **glass mất blur hoàn toàn**. Luôn đặt `-webkit-` **trước**. Đã kiểm chứng: `getComputedStyle(el).backdropFilter === "none"` |
| `prefers-reduced-motion` đổi `.glass-dark` sang nền sáng | Chữ trắng trên nền trắng → **không đọc được gì**. `.glass-dark` phải giữ nền tối đục (`#0b1f3f`) khi tắt blur |
| `glass-dark` alpha quá thấp (0.62) trên nền sáng | Màu kết quả ≈ `#5f6d80` → chữ trắng chỉ đạt **4.0:1**, dưới ngưỡng 4.5:1. Dùng **0.88** → 11.5:1 |

## 15. Định nghĩa "xong"

Giao diện đạt khi:

1. Người mới vào vẫn **tìm được chức năng trong ≤ 2 giây** — glass không làm rối
2. Bảng 50 dòng scroll mượt 60fps
3. Nhân viên kho đọc được mã đơn hàng / số lượng **không cần nheo mắt**
4. Sidebar/header nổi rõ là "khung điều hướng", dữ liệu trông là "nội dung"
5. Landing page đẹp nhưng **không** dùng lại style đó cho trang nghiệp vụ
6. `tsc` + `build` + `eslint` sạch

## 16. Tham chiếu nhanh

| Cần gì | Dùng class |
|---|---|
| Khung nổi (card, toolbar, bell) | `glass` |
| Header dính, modal, drawer | `glass glass-strong` |
| Sidebar navy | `glass-dark` |
| Nền trang nội bộ | `app-canvas` |
| Table, form, input, danh sách | `surface-flat` |
| Card có viền sáng mé trên | `glass glass-edge relative` |

**Đừng dùng `glass` cho:** row table, `<Input>`, `<Form>`, `<Pagination>`, inline code,
vùng chứa chữ dày đặc.

| Đã huỷ / vô hiệu | `#64748b` | `rgba(100,116,139,0.10)` | Tag cancelled |
