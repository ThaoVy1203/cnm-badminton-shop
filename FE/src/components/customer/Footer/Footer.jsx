import logoFooter from '../../../assets/images/logo_footer.png'
import './Footer.css'

function Footer({ storeSettings = null }) {
  const storeHotline = storeSettings?.hotline || '19000311'
  const storeEmail = storeSettings?.email || 'goodmintonshop@gmail.com'
  const storeAddress = storeSettings?.address || '48 Cao Thắng, P.Hải Châu, TP.Đà Nẵng'

  return (
    <footer id="footer" className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div className="site-footer__col">
            <div className="footer-brand">
              <img src={logoFooter} alt="Logo Goodminton" className="footer-brand__logo" />
              <div className="footer-brand__text">
                <span className="footer-brand__name">Goodminton</span>
                <span className="footer-brand__tagline">Badminton Store</span>
              </div>
            </div>
            <p className="site-footer__text">
              Badminton Store – Your Game, Your Style. Hệ thống bán lẻ vợt, giày và phụ kiện cầu
              lông chính hãng.
            </p>
          </div>

          <div className="site-footer__col">
            <h3 className="site-footer__heading">Thông tin liên hệ</h3>
            <p className="site-footer__text">Hotline: {storeHotline}</p>
            <p className="site-footer__text">Email: {storeEmail}</p>
            <p className="site-footer__text">{storeAddress}</p>
          </div>

          <div className="site-footer__col">
            <h3 className="site-footer__heading">Chính sách</h3>
            <a href="#/about" className="site-footer__link">
              Chính sách bảo hành chính hãng
            </a>
            <a href="#/about" className="site-footer__link">
              Đổi trả trong 7 ngày
            </a>
            <a href="#/about" className="site-footer__link">
              Thanh toán bảo mật Stripe
            </a>
          </div>

          <div className="site-footer__col">
            <h3 className="site-footer__heading">Kết nối với chúng tôi</h3>
            <div className="social-links">
              <a
                href={`mailto:${storeEmail}`}
                aria-label="Gmail Goodminton"
                className="social-links__item"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z" />
                </svg>
              </a>
              <a
                href="#facebook"
                aria-label="Facebook Goodminton"
                className="social-links__item"
                onClick={(event) => event.preventDefault()}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
                </svg>
              </a>
              <a
                href="#instagram"
                aria-label="Instagram Goodminton"
                className="social-links__item"
                onClick={(event) => event.preventDefault()}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="site-footer__bottom">
          <p className="site-footer__copy">
            © 2026 Goodminton Badminton Store. All rights reserved.
          </p>
          <p className="site-footer__partners">YONEX · VICTOR · LI-NING OFFICIAL PARTNER</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
