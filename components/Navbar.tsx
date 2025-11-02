'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function Navbar() {
  const pathname = usePathname()

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/compare', label: 'Compare' },
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/chat', label: 'Chat' },
  ]

  return (
    <nav className="sticky top-0 z-40 backdrop-blur-md bg-[#e8e8e8]/70 shadow-soft">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <div className="flex-shrink-0 flex items-center">
              <Link href="/" className="text-xl font-bold text-[#1f1f1f] hover:text-[#6366f1] transition-colors">
                Laptop Finder AI Pro
              </Link>
            </div>
            <div className="hidden sm:ml-6 sm:flex sm:space-x-6">
              {navLinks.map((link) => {
                const isActive = pathname === link.href
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`inline-flex items-center px-2 pt-1 border-b-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'border-[#6366f1] text-[#1f1f1f]'
                        : 'border-transparent text-[#4b4b4b] hover:text-[#1f1f1f] hover:border-[#cfcfcf]'
                    }`}
                  >
                    {link.label}
                  </Link>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}

