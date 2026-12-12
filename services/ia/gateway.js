const config = require('../../config')

class IAGateway {
  constructor(customConfig = null) {
    this.cfg = customConfig || config.ia
    this.indices = { openai: 0, groq: 0, gemini: 0, openrouter: 0 }
    this.cooldownUntil = new Map() // key -> timestamp
  }

  getProviderOrder() {
    const all = ['openai', 'gemini', 'openrouter', 'groq']
    const primary = all.includes(this.cfg.provider) ? this.cfg.provider : 'openai'
    return [primary, ...all.filter((p) => p !== primary)]
  }

  getNextKey(provider) {
    const keys = this.cfg[provider]?.keys || []
    if (keys.length === 0) return null

    const now = Date.now()
    for (let attempt = 0; attempt < keys.length; attempt++) {
      const idx = (this.indices[provider] + attempt) % keys.length
      const key = keys[idx]
      const until = this.cooldownUntil.get(`${provider}:${key}`) || 0
      if (until <= now) {
        this.indices[provider] = (idx + 1) % keys.length
        return key
      }
    }
    return null
  }

  markCooldown(provider, key, status) {
    const ms = status === 429 ? this.cfg.cooldownMs : Math.min(this.cfg.cooldownMs, 30000)
    this.cooldownUntil.set(`${provider}:${key}`, Date.now() + ms)
  }

  hasAnyConfiguredKey() {
    return (
      (this.cfg.openai?.keys?.length || 0) > 0 ||
      (this.cfg.groq?.keys?.length || 0) > 0 ||
      (this.cfg.gemini?.keys?.length || 0) > 0 ||
      (this.cfg.openrouter?.keys?.length || 0) > 0
    )
  }

  getStatus() {
    return {
      providerPrincipal: this.cfg.provider,
      openaiKeys: this.cfg.openai?.keys?.length || 0,
      groqKeys: this.cfg.groq?.keys?.length || 0,
      geminiKeys: this.cfg.gemini?.keys?.length || 0,
      openrouterKeys: this.cfg.openrouter?.keys?.length || 0,
      modoDemoForzado: this.cfg.provider === 'demo' || !this.hasAnyConfiguredKey()
    }
  }

  async fetchWithTimeout(url, options) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.cfg.timeoutMs || 20000)
    try {
      return await fetch(url, { ...options, signal: controller.signal })
    } finally {
      clearTimeout(timer)
    }
  }

  async callOpenAIResponses(apiKey, { systemPrompt, messages, tools }) {
    const input = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m) => ({ role: m.role, content: m.content }))
    ]

    const formattedTools = (tools || []).map((t) => ({
      type: 'function',
      name: t.name,
      description: t.description,
      parameters: t.parameters
    }))

    const body = {
      model: this.cfg.openai.model,
      input,
      ...(formattedTools.length > 0 ? { tools: formattedTools } : {})
    }

    const res = await this.fetchWithTimeout('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify(body)
    })

    if (!res.ok) {
      const err = new Error(`OpenAI HTTP ${res.status}`)
      err.status = res.status
      throw err
    }

    const data = await res.json()
    const toolCalls = []
    let text = data.output_text || ''

    if (Array.isArray(data.output)) {
      for (const item of data.output) {
        if (item.type === 'function_call') {
          let parsedArgs = {}
          try {
            parsedArgs = typeof item.arguments === 'string' ? JSON.parse(item.arguments) : (item.arguments || {})
          } catch (_e) {
            parsedArgs = {}
          }
          toolCalls.push({
            id: item.call_id || item.id,
            name: item.name,
            arguments: parsedArgs
          })
        } else if (item.type === 'message' && Array.isArray(item.content)) {
          for (const c of item.content) {
            if (c.type === 'output_text' && c.text) {
              text += (text ? '\n' : '') + c.text
            }
          }
        }
      }
    }

    return { text: text.trim(), toolCalls, provider: 'openai', model: this.cfg.openai.model }
  }

  async callChatCompletions(provider, url, model, apiKey, { systemPrompt, messages, tools, extraHeaders = {} }) {
    const formattedMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m) => ({ role: m.role, content: m.content }))
    ]

    const formattedTools = (tools || []).map((t) => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters
      }
    }))

    const body = {
      model,
      messages: formattedMessages,
      temperature: 0.4,
      ...(formattedTools.length > 0 ? { tools: formattedTools, tool_choice: 'auto' } : {})
    }

    const res = await this.fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        ...extraHeaders
      },
      body: JSON.stringify(body)
    })

    if (!res.ok) {
      const err = new Error(`${provider} HTTP ${res.status}`)
      err.status = res.status
      throw err
    }

    const data = await res.json()
    const choice = data.choices?.[0]?.message || {}
    const toolCalls = []

    if (Array.isArray(choice.tool_calls)) {
      for (const tc of choice.tool_calls) {
        let parsedArgs = {}
        try {
          parsedArgs = typeof tc.function?.arguments === 'string'
            ? JSON.parse(tc.function.arguments)
            : (tc.function?.arguments || {})
        } catch (_e) {
          parsedArgs = {}
        }
        toolCalls.push({
          id: tc.id,
          name: tc.function?.name,
          arguments: parsedArgs
        })
      }
    }

    return {
      text: (choice.content || '').trim(),
      toolCalls,
      provider,
      model
    }
  }

  async generate({ systemPrompt, messages, tools }) {
    if (this.cfg.provider === 'demo' || !this.hasAnyConfiguredKey()) {
      return { fallbackDemo: true, reason: 'Sin claves de IA configuradas' }
    }

    const order = this.getProviderOrder()
    const errors = []

    for (const provider of order) {
      const keys = this.cfg[provider]?.keys || []
      if (keys.length === 0) continue

      for (let tries = 0; tries < keys.length; tries++) {
        const key = this.getNextKey(provider)
        if (!key) break

        try {
          if (provider === 'openai') {
            return await this.callOpenAIResponses(key, { systemPrompt, messages, tools })
          }
          if (provider === 'groq') {
            return await this.callChatCompletions(
              'groq',
              'https://api.groq.com/openai/v1/chat/completions',
              this.cfg.groq.model,
              key,
              { systemPrompt, messages, tools }
            )
          }
          if (provider === 'gemini') {
            return await this.callChatCompletions(
              'gemini',
              'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
              this.cfg.gemini.model,
              key,
              { systemPrompt, messages, tools }
            )
          }
          if (provider === 'openrouter') {
            const modelos = Array.from(new Set([
              this.cfg.openrouter.model || 'openrouter/free',
              'openrouter/free',
              'meta-llama/llama-3.3-70b-instruct:free'
            ]))
            let lastErr = null
            for (const mdl of modelos) {
              try {
                return await this.callChatCompletions(
                  'openrouter',
                  'https://openrouter.ai/api/v1/chat/completions',
                  mdl,
                  key,
                  {
                    systemPrompt,
                    messages,
                    tools,
                    extraHeaders: {
                      'HTTP-Referer': config.appUrl || 'http://localhost:3000',
                      'X-Title': 'Sabores Milenarios'
                    }
                  }
                )
              } catch (e) {
                lastErr = e
                if (e.status === 402 || e.status === 404 || e.status === 400) continue
                throw e
              }
            }
            if (lastErr) throw lastErr
          }
        } catch (err) {
          const status = err.status || 500
          errors.push(`${provider}: ${err.message}`)
          if (status === 429 || status >= 500 || err.name === 'AbortError' || status === 401) {
            this.markCooldown(provider, key, status)
            continue
          }
          break
        }
      }
    }

    return {
      fallbackDemo: true,
      reason: errors.length > 0 ? errors.join(' | ') : 'Proveedores en enfriamiento'
    }
  }
}

module.exports = IAGateway
