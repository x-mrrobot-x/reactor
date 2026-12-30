import GeminiKeys from "./gemini-keys.js";
import Registry from "./registry.js";

export default {
  providers: {
    keyboard: { enabled: true },
    app: { enabled: false },
    clipboard: { enabled: false },
    notification: { enabled: false }
  },
  rules_by_provider: {
    keyboard: [
      {
        id: "rule_seed1",
        enabled: true,
        name: "Resposta rápida Pix",
        event: { type: "typed_text" },
        conditions: [{ field: "input", operator: "ends_with", value: "@pix" }],
        actions: [
          {
            type: "text_replacer",
            config: { text: "Chave PIX: 123.456.789-00" }
          }
        ]
      },
      {
        id: "rule_seed4",
        enabled: true,
        name: "Perguntar para IA",
        event: { type: "typed_text" },
        conditions: [{ field: "input", operator: "ends_with", value: "@ia" }],
        actions: [
          {
            type: "ai",
            config: {
              inputVariable: "input",
              systemInstructions:
                "Você é um assistente de respostas rápidas integrado ao teclado do usuário. Responda à pergunta ou pedido de forma direta, objetiva e curta — preferencialmente em uma ou duas frases, sem saudações, introduções ou explicações desnecessárias. Vá direto ao ponto, como se estivesse completando o texto que a pessoa está digitando. Não use markdown, listas ou formatação, apenas texto corrido. Se a resposta exigir um dado factual ou numérico, informe apenas o essencial.",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed5",
        enabled: true,
        name: "Traduzir para Inglês",
        event: { type: "typed_text" },
        conditions: [{ field: "input", operator: "ends_with", value: "@en" }],
        actions: [
          {
            type: "translate",
            config: {
              inputVariable: "input",
              language: "en",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed6",
        enabled: true,
        name: "Traduzir para Português",
        event: { type: "typed_text" },
        conditions: [{ field: "input", operator: "ends_with", value: "@pt" }],
        actions: [
          {
            type: "translate",
            config: {
              inputVariable: "input",
              language: "pt",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed7",
        enabled: true,
        name: "Traduzir para Espanhol",
        event: { type: "typed_text" },
        conditions: [{ field: "input", operator: "ends_with", value: "@es" }],
        actions: [
          {
            type: "translate",
            config: {
              inputVariable: "input",
              language: "es",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed8",
        enabled: true,
        name: "Deixar texto formal",
        event: { type: "typed_text" },
        conditions: [
          { field: "input", operator: "ends_with", value: "@formal" }
        ],
        actions: [
          {
            type: "ai",
            config: {
              inputVariable: "input",
              systemInstructions:
                "Reescreva o texto do usuário utilizando um tom formal e profissional, adequado para e-mails corporativos ou comunicações oficiais. Mantenha o mesmo significado e intenção da mensagem original, apenas ajustando vocabulário, gramática e estrutura das frases para soar mais educado e respeitoso. Não adicione saudações, despedidas ou informações que não estavam no texto original. Responda apenas com o texto reescrito, sem comentários adicionais.",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed9",
        enabled: true,
        name: "Deixar texto casual",
        event: { type: "typed_text" },
        conditions: [
          { field: "input", operator: "ends_with", value: "@casual" }
        ],
        actions: [
          {
            type: "ai",
            config: {
              inputVariable: "input",
              systemInstructions:
                "Reescreva o texto do usuário utilizando um tom casual e descontraído, como numa conversa com um amigo próximo. Simplifique frases muito formais e use uma linguagem mais leve e natural, sem soar deselegante. Mantenha o significado original da mensagem. Responda apenas com o texto reescrito, sem comentários adicionais.",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed10",
        enabled: true,
        name: "Corrigir texto",
        event: { type: "typed_text" },
        conditions: [
          { field: "input", operator: "ends_with", value: "@corrigir" }
        ],
        actions: [
          {
            type: "ai",
            config: {
              inputVariable: "input",
              systemInstructions:
                "Corrija a ortografia, a gramática e a pontuação do texto do usuário, mantendo o sentido, o tom e o estilo originais da mensagem. Não reescreva além do necessário para corrigir os erros — preserve a forma como a pessoa se expressa. Responda apenas com o texto corrigido, sem explicações sobre o que foi alterado.",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed11",
        enabled: true,
        name: "Resumir texto",
        event: { type: "typed_text" },
        conditions: [
          { field: "input", operator: "ends_with", value: "@resumir" }
        ],
        actions: [
          {
            type: "ai",
            config: {
              inputVariable: "input",
              systemInstructions:
                "Resuma o texto do usuário de forma clara e objetiva, mantendo apenas as informações mais importantes. O resumo deve ser significativamente mais curto que o original, preservando o sentido central da mensagem. Responda apenas com o resumo, sem introduções como 'aqui está o resumo' ou comentários adicionais.",
              outputMode: "replace_field"
            }
          }
        ]
      },
      {
        id: "rule_seed12",
        enabled: true,
        name: "Adicionar emojis",
        event: { type: "typed_text" },
        conditions: [
          { field: "input", operator: "ends_with", value: "@emoji" }
        ],
        actions: [
          {
            type: "ai",
            config: {
              inputVariable: "input",
              systemInstructions:
                "Reescreva o texto do usuário adicionando emojis relevantes e adequados ao contexto, de forma natural e sem exagero. Não altere o conteúdo ou o significado da mensagem original — apenas insira emojis nos pontos em que fizer sentido para deixar o texto mais expressivo. Responda apenas com o texto com os emojis adicionados.",
              outputMode: "replace_field"
            }
          }
        ]
      }
    ],
    app: [],
    notification: [
      {
        id: "rule_seed3",
        enabled: false,
        name: "Alerta de promoção",
        event: { type: "notification_received" },
        conditions: [
          { field: "body", operator: "contains", value: "promoção" }
        ],
        actions: [
          { type: "run_task", config: { task: "TK_DismissNotification" } }
        ]
      }
    ],
    clipboard: []
  },
  settings: {
    theme: "dark",
    language: "pt",
    ruleViewMode: "grouped",
    gemini: GeminiKeys.normalizeSettings(null, Registry.DEFAULT_GEMINI_MODEL),
    fileLoggingEnabled: false
  }
};
