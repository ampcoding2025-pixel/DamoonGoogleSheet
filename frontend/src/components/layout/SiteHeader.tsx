"use client";

import Image from "next/image";
import Link from "next/link";

type SiteHeaderProps = {
  homeHref?: string;
  showPlistLink?: boolean;
};

export function SiteHeader({ homeHref = "/", showPlistLink = true }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="header-col-right">
          <Link className="site-logo" href={homeHref} aria-label="دامون هایپرصنعت">
            <Image src="/damoon-logo.webp" width={133} height={30} alt="دامون هایپرصنعت" priority />
          </Link>
          <div className="header-search-form">
            <form role="search" onSubmit={(e) => e.preventDefault()}>
              <input type="text" name="s" placeholder="جستجو " autoComplete="off" />
              <span className="header-search-icon" aria-hidden>
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="19" fill="none" viewBox="0 0 18 19">
                  <path stroke="#707EAE" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M13.125 13.375 16.5 16.75" />
                  <path stroke="#707EAE" strokeLinejoin="round" strokeWidth="1.5" d="M15 8.5a6.75 6.75 0 1 0-13.5 0 6.75 6.75 0 0 0 13.5 0Z" />
                </svg>
              </span>
            </form>
          </div>
        </div>
        <div className="header-col-left">
          <div className="header-actions">
            <div className="head-account">
              <button type="button" className="head-account-btn" aria-label="حساب کاربری">
                <span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="22" fill="none" viewBox="0 0 20 22">
                    <path stroke="#2B3674" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4.578 14.732c-1.415.842-5.125 2.562-2.865 4.715 1.103 1.051 2.332 1.803 3.878 1.803h8.818c1.545 0 2.775-.752 3.878-1.803 2.26-2.153-1.45-3.873-2.865-4.715a10.66 10.66 0 0 0-10.844 0" />
                    <path stroke="#2B3674" strokeWidth="1.5" d="M14.5 5.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z" />
                  </svg>
                </span>
              </button>
              <div className="head-account-menu">
                <ul>
                  <li>
                    <Link href="/">پنل مدیریت</Link>
                  </li>
                  {showPlistLink && (
                    <li>
                      <Link href="/plist">کاتالوگ</Link>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
