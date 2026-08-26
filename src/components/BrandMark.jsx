// شعار الأكاديمية — إن لم يوجد ملف public/logo.png يظهر رمز النجمة كبديل تلقائيًا
export default function BrandMark({ size = 30, className = "" }) {
  return (
    <span className={`brand-mark ${className}`} style={{ width: size, height: size, display: 'inline-block' }}>
      <img
        src={`${import.meta.env.BASE_URL}logo.png`}
        alt="شعار الأكاديمية الجهوية للتربية والتكوين — جهة مراكش آسفي"
        width={size}
        height={size}
        className="brand-logo-img"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
          e.currentTarget.nextElementSibling.style.display = 'block';
        }}
      />
      <svg
        className="star brand-fallback-star"
        viewBox="0 0 100 100"
        fill="none"
        width={size}
        height={size}
        style={{ display: 'none' }}
      >
        <g fill="#E8C878">
          <path d="M50 4 L58 34 L50 50 L42 34 Z" />
          <path d="M96 50 L66 58 L50 50 L66 42 Z" />
          <path d="M50 96 L42 66 L50 50 L58 66 Z" />
          <path d="M4 50 L34 42 L50 50 L34 58 Z" />
          <path d="M83 17 L60 39 L50 50 L61 39 Z" opacity=".85" />
          <path d="M83 83 L61 61 L50 50 L61 61 Z" opacity=".85" />
          <path d="M17 83 L39 61 L50 50 L39 61 Z" opacity=".85" />
          <path d="M17 17 L39 39 L50 50 L39 39 Z" opacity=".85" />
        </g>
      </svg>
    </span>
  );
}
