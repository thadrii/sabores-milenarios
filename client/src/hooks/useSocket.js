import { useEffect, useRef } from 'react'
import { io } from 'socket.io-client'

export function useSocket({ token, sesionToken, handlers = {} }) {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  useEffect(() => {
    if (!token && !sesionToken) return undefined

    const socket = io({
      auth: {
        ...(token ? { token } : {}),
        ...(sesionToken ? { sesionToken } : {})
      },
      transports: ['websocket', 'polling']
    })

    const eventNames = [
      'pedidoNuevo',
      'pedidoActualizado',
      'pedidoListo',
      'mesaActualizada',
      'llamadoMozo',
      'cartaActualizada',
      'carritoActualizado'
    ]

    for (const ev of eventNames) {
      socket.on(ev, (payload) => {
        if (typeof handlersRef.current[ev] === 'function') {
          handlersRef.current[ev](payload)
        }
      })
    }

    return () => {
      socket.disconnect()
    }
  }, [token, sesionToken])
}
