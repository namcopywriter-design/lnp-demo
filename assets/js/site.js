// Web TS. Lê Nguyên Phương — hành vi chung (không thư viện)
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Menu: đổi nền khi cuộn; mở/đóng trên điện thoại
  const menu = $('#menu');
  const cuon = () => menu && menu.classList.toggle('da-cuon', scrollY > 40);
  addEventListener('scroll', cuon, { passive: true }); cuon();
  const mo = $('.menu-mo');
  mo && mo.addEventListener('click', () => {
    const dangMo = document.body.classList.toggle('menu-dang-mo');
    mo.setAttribute('aria-expanded', dangMo);
    mo.setAttribute('aria-label', dangMo ? 'Đóng menu' : 'Mở menu');
  });
  $$('.menu-ds a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-dang-mo')));

  // Năm ở chân trang luôn là năm hiện tại (bài học JP: "© 2023" bị bỏ quên)
  $$('[data-nam]').forEach(e => (e.textContent = new Date().getFullYear()));

  // Video: chỉ tải YouTube khi bấm (nhẹ trang)
  $$('.video[data-yt]').forEach(v => {
    const id = v.dataset.yt;
    if (!v.querySelector('img')) {
      const img = new Image(); img.alt = v.dataset.ten || 'Video';
      img.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`; img.decoding = 'async';
      // Ảnh bìa nét 1280x720; video nào không có bản này thì lùi về bản 480x360
      img.onerror = () => { img.onerror = null; img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; };
      v.prepend(img);
    }
    const choi = () => {
      v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="${v.dataset.ten || 'Video'}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    };
    v.addEventListener('click', choi);
    v.addEventListener('keydown', e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), choi()));
  });

  // Sự kiện: tự ẩn buổi đã qua, tự báo khi trống (bài học JP: trang sự kiện bị cũ)
  $$('[data-su-kien]').forEach(ds => {
    const homNay = new Date(); homNay.setHours(0, 0, 0, 0);
    const con = $$('li[data-ngay]', ds).filter(li => {
      const qua = new Date(li.dataset.ngay + 'T23:59:59') < homNay;
      if (qua) li.remove();
      return !qua;
    });
    const gioiHan = +ds.dataset.toiDa || 99;
    con.slice(gioiHan).forEach(li => li.remove());
    if (!con.length) {
      const li = document.createElement('li'); li.className = 'trong';
      li.textContent = 'Hiện chưa có lịch mới. Đăng ký bản tin để nhận lịch chuyên đề.';
      ds.append(li);
    }
  });

  // Link sang WISEDUCATION: tự gắn UTM nếu thiếu
  const utm = (window.LNP && LNP.utm) || '';
  $$('a[href*="wiseducation.vn"]').forEach(a => {
    if (!utm || a.href.includes('utm_source=')) return;
    const u = new URL(a.href);
    utm.split('&').forEach(kv => { const [k, v] = kv.split('='); u.searchParams.set(k, v); });
    if (!u.searchParams.get('utm_campaign')) u.searchParams.set('utm_campaign', location.pathname.replace(/\//g, '') || 'trang-chu');
    a.href = u.toString();
    a.rel = 'noopener';
  });

  // Biểu mẫu: gửi tới địa chỉ cấu hình (CRM/Apps Script). Chưa cấu hình thì báo rõ, không giả vờ đã gửi.
  $$('form[data-loai]').forEach(f => {
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const bao = $('.bao', f); const nut = $('button[type=submit]', f);
      if (f.website && f.website.value) return; // bẫy thư rác
      if (!f.checkValidity()) { f.reportValidity(); return; }
      const dl = Object.fromEntries(new FormData(f));
      delete dl.website;
      dl.loai_form = f.dataset.loai; dl.trang = location.pathname; dl.thoi_gian = new Date().toISOString();
      new URLSearchParams(location.search).forEach((v, k) => k.startsWith('utm_') && (dl[k] = v));
      const dich = window.LNP && LNP.guiForm;
      if (!dich) {
        bao.className = 'bao loi';
        bao.textContent = 'Biểu mẫu chưa nối với hệ thống nhận tin (bản xem trước). Vui lòng liên hệ qua Facebook trong lúc chờ.';
        console.info('[form chưa nối]', dl);
        return;
      }
      nut.disabled = true; bao.className = 'bao'; bao.textContent = 'Đang gửi…';
      try {
        const r = await fetch(dich, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(dl) });
        if (!r.ok) throw new Error(r.status);
        f.reset(); bao.className = 'bao ok';
        bao.textContent = f.dataset.cam || 'Cảm ơn bạn, thông tin đã được gửi.';
        window.fbq && fbq('track', 'Lead', { content_name: dl.loai_form });
        window.gtag && gtag('event', 'generate_lead', { form: dl.loai_form });
      } catch (err) {
        bao.className = 'bao loi'; bao.textContent = 'Chưa gửi được. Vui lòng thử lại hoặc nhắn qua Facebook.';
      } finally { nut.disabled = false; }
    });
  });

  // Xem nhanh các chỗ chờ Tiến sĩ chốt: thêm ?can-chot vào địa chỉ
  if (new URLSearchParams(location.search).has('can-chot')) document.body.classList.add('xem-can-chot');
})();

// Đồng ý cookie + đo lường (GA4, Meta Pixel chỉ tải khi khách cho phép và đã có mã)
(() => {
  const cfg = window.LNP || {};
  const KHOA = 'lnp-dong-y';
  let chon = null; try { chon = localStorage.getItem(KHOA); } catch (e) {}
  const bat = () => {
    if (cfg.ga4) {
      const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + cfg.ga4; document.head.append(s);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
      gtag('js', new Date()); gtag('config', cfg.ga4);
    }
    if (cfg.pixel) {
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', cfg.pixel); fbq('track', 'PageView');
    }
  };
  // Bấm sang WISEDUCATION / đặt lịch: ghi sự kiện (chỉ khi đo lường đã bật)
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="wiseducation.vn"]'); if (!a) return;
    window.gtag && gtag('event', 'sang_wiseducation', { link_url: a.href });
    window.fbq && fbq('trackCustom', 'SangWISE', { url: a.href });
  });
  if (chon === 'co') { bat(); return; }
  if (chon === 'khong' || (!cfg.ga4 && !cfg.pixel)) return; // chưa có mã đo thì không làm phiền khách
  const h = document.createElement('div'); h.className = 'hop-cookie'; h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', 'Cookie');
  h.innerHTML = '<p>Trang dùng công cụ đo lường (Google Analytics, Meta Pixel) để hiểu nội dung nào hữu ích. Bạn có thể từ chối mà vẫn dùng trang bình thường. <a href="/lnp-demo/chinh-sach-rieng-tu/">Chính sách</a></p><div><button type="button" data-c="khong">Từ chối</button><button type="button" data-c="co">Cho phép</button></div>';
  h.addEventListener('click', e => { const c = e.target.dataset.c; if (!c) return; try { localStorage.setItem(KHOA, c); } catch (x) {} h.remove(); if (c === 'co') bat(); });
  document.body.append(h);
})();
