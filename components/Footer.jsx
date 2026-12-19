'use client';

import { usePathname } from 'next/navigation';

export default function Footer() {
  const pathname = usePathname();
  const hasMobilePayBar = pathname === '/checkout';

  return (
    <footer
      className={`site-footer${hasMobilePayBar ? ' site-footer-paybar' : ''}`}
      role="contentinfo"
    >
      Made with ❤️ by Ujjaldeep
    </footer>
  );
}
