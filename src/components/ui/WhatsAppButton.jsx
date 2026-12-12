import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { MessageCircle, X } from 'lucide-react'
import { DEALMATCH_WHATSAPP } from '@/lib/contact'

const DEALMATCH_WA = DEALMATCH_WHATSAPP // Central DealMatch business gateway - NEVER expose personal numbers

export default function WhatsAppButton() {
  const [visible, setVisible] = useState(false)
  const [open,    setOpen]    = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 2000)
    return () => clearTimeout(t)
  }, [])

  const openChat = () => {
    const msg = encodeURIComponent('Hi DealMatch! I need help with a property.')
    window.open('https://wa.me/' + DEALMATCH_WA + '?text=' + msg, '_blank')
  }

  if (!visible) return null

  return (
    // On mobile the fixed tab bar (about 56px plus the safe area) sits at the bottom, so lift the button above it.
    <div className="fixed right-4 z-40 flex flex-col items-end gap-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            className="rounded-2xl overflow-hidden shadow-2xl w-64"
            style={{ backgroundColor: 'var(--dm-paper)', border: '1px solid var(--dm-line)' }}
          >
            <div className="p-4 flex items-center gap-3" style={{ backgroundColor: '#25D366' }}>
              <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-black text-sm"
                style={{ backgroundColor: 'rgba(255,255,255,0.25)' }}>
                DM
              </div>
              <div>
                <p className="text-white font-bold text-sm">DealMatch Support</p>
                <p className="text-xs" style={{ color: 'rgba(255,255,255,0.75)' }}>Typically replies instantly</p>
              </div>
            </div>
            <div className="p-4">
              <div className="rounded-2xl rounded-tl-none p-3 mb-3 text-sm"
                style={{ backgroundColor: 'rgba(37,211,102,0.1)', color: 'var(--dm-deep)' }}>
                Hi! How can we help you today?
              </div>
              <button onClick={openChat}
                className="w-full py-3 rounded-2xl text-sm font-bold text-white"
                style={{ backgroundColor: '#25D366' }}>
                Chat on WhatsApp →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close WhatsApp chat options' : 'Chat with DealMatch on WhatsApp'}
        aria-expanded={open}
        className="w-14 h-14 rounded-full flex items-center justify-center shadow-2xl relative"
        style={{ backgroundColor: '#25D366' }}
      >
        <AnimatePresence mode="wait">
          {open
            ? <motion.div key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                <X size={22} color="white" />
              </motion.div>
            : <motion.div key="chat" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
              </motion.div>
          }
        </AnimatePresence>
        {/* Pulse ring */}
        <span className="absolute inset-0 rounded-full animate-ping opacity-20" style={{ backgroundColor: '#25D366' }} />
      </motion.button>
    </div>
  )
}
