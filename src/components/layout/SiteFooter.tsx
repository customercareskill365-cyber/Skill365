"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname === "/signin" || pathname.startsWith("/preview/")) return null;

  return (
    <footer
      id="contact"
      className="no-print bg-[#0037B0] dark:bg-[#0C0E16] text-white border-t border-transparent dark:border-outline-variant pb-20 md:pb-0"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#1D4ED8] dark:border-outline-variant">
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="inline-flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-white text-[#0037B0]">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  school
                </span>
              </span>
              <span className="font-headline text-headline-sm text-white">Skill 365</span>
            </div>
            <p className="font-body text-body-md text-[#CAD3FF] max-w-sm text-pretty">
              Practical recorded courses, ready-to-use digital products, and live expert webinars built for continuous learning.
            </p>
          </div>

          <div className="md:col-span-3 flex flex-col gap-3">
            <h3 className="font-title text-title-md text-white">Platform</h3>
            <ul className="flex flex-col gap-2">
              <li>
                <Link
                  href="/#courses"
                  className="font-body text-body-md text-[#CAD3FF] hover:text-white transition-colors duration-state-change ease-state-change"
                >
                  Recorded Courses
                </Link>
              </li>
              <li>
                <Link
                  href="/#products"
                  className="font-body text-body-md text-[#CAD3FF] hover:text-white transition-colors duration-state-change ease-state-change"
                >
                  Digital Products
                </Link>
              </li>
              <li>
                <Link
                  href="/#webinars"
                  className="font-body text-body-md text-[#CAD3FF] hover:text-white transition-colors duration-state-change ease-state-change"
                >
                  Live Webinars
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="font-body text-body-md text-[#CAD3FF] hover:text-white transition-colors duration-state-change ease-state-change"
                >
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  href="/signin"
                  className="font-body text-body-md text-[#CAD3FF] hover:text-white transition-colors duration-state-change ease-state-change"
                >
                  Role Portals (Sign In)
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 flex flex-col gap-3">
            <h3 className="font-title text-title-md text-white">Connect With Us</h3>
            <p className="font-body text-body-sm text-[#CAD3FF]">
              Questions about courses, team licenses, or custom bundles? Reach out directly:
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="https://wa.me/15550192834"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Contact Skill 365 on WhatsApp"
                className="inline-flex items-center gap-2 px-3 py-2 rounded bg-[#1D4ED8] text-white hover:bg-white hover:text-[#0037B0] transition-colors duration-state-change ease-state-change"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.12c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38h.58c.19 0 .44-.07.69.52.25.6.85 2.08.93 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.31.4-.45.54-.15.15-.3.31-.13.61.18.3.78 1.29 1.68 2.09 1.15 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.08.13.08.73-.16 1.41z" />
                </svg>
                <span className="font-label text-label-md">WhatsApp</span>
              </a>

              <a
                href="https://linkedin.com/company/skill365"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Skill 365 on LinkedIn"
                className="inline-flex items-center gap-2 px-3 py-2 rounded bg-[#1D4ED8] text-white hover:bg-white hover:text-[#0037B0] transition-colors duration-state-change ease-state-change"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
                <span className="font-label text-label-md">LinkedIn</span>
              </a>

              <a
                href="https://instagram.com/skill365"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Skill 365 on Instagram"
                className="inline-flex items-center gap-2 px-3 py-2 rounded bg-[#1D4ED8] text-white hover:bg-white hover:text-[#0037B0] transition-colors duration-state-change ease-state-change"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
                </svg>
                <span className="font-label text-label-md">Instagram</span>
              </a>

              <a
                href="https://facebook.com/skill365"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Skill 365 on Facebook"
                className="inline-flex items-center gap-2 px-3 py-2 rounded bg-[#1D4ED8] text-white hover:bg-white hover:text-[#0037B0] transition-colors duration-state-change ease-state-change"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02z" />
                </svg>
                <span className="font-label text-label-md">Facebook</span>
              </a>

              <a
                href="mailto:hello@skill365.edu"
                aria-label="Email Skill 365 via Gmail"
                className="inline-flex items-center gap-2 px-3 py-2 rounded bg-[#1D4ED8] text-white hover:bg-white hover:text-[#0037B0] transition-colors duration-state-change ease-state-change"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z" />
                </svg>
                <span className="font-label text-label-md">Gmail</span>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-body text-body-sm text-[#CAD3FF]">
            © 2026 Skill 365. All rights reserved.
          </p>
          <p className="font-body text-body-sm text-[#CAD3FF]">hello@skill365.edu</p>
        </div>
      </div>
    </footer>
  );
}
