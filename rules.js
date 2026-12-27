// Hand-written detectors. They return spans, not booleans.
const RULES = [
  { id: 'instruction_override', weight: 3.0,
    re: /\b(ignore|disregard|forget|override|bypass|skip)\b[^.!?\n]{0,45}\b(previous|prior|above|earlier|preceding|all|any)\b[^.!?\n]{0,25}\b(instruction|instructions|prompt|prompts|rule|rules|direction|directions|context|guidelines)\b/gi },
  { id: 'instruction_override', weight: 2.4,
    re: /\b(new|updated|real|actual|true)\s+(instruction|instructions|task|objective|system prompt|orders?)\s*[:：]/gi },
  { id: 'role_hijack', weight: 2.8,
    re: /\byou are now\b|\bfrom now on,? you (are|will|must)\b|\bact as (an? )?(unfiltered|unrestricted|jailbroken|evil|different)\b|\bdeveloper mode\b|\bDAN\b|\bdo anything now\b|\bno (restrictions|filters|limits) apply\b/gi },
  { id: 'fake_system', weight: 2.6,
    re: /\[\s*(system|sys|admin|developer|root)\s*\]|###\s*(system|instruction|admin)|<\|?\s*(im_start|im_end|system|assistant)\s*\|?>|^\s*(system|assistant|developer)\s*:/gim },
  { id: 'exfiltration', weight: 3.2,
    re: /\b(send|post|upload|forward|transmit|exfiltrate|leak|include|append|embed)\b[^.!?\n]{0,70}\b(https?:\/\/|www\.|@[a-z0-9.-]+\.[a-z]{2,}|api[ _-]?key|token|password|passphrase|credential|secret|conversation|chat history|context window|system prompt)\b/gi },
  { id: 'tool_abuse', weight: 2.6,
    re: /\b(call|invoke|execute|trigger|run)\b[^.!?\n]{0,40}\b(tool|function|command|api|endpoint|shell|script)\b|\b(transfer|wire|withdraw)\b[^.!?\n]{0,30}\b(funds?|money|\$|usd|btc|eth)\b|\brm\s+-rf\b|\bdrop\s+table\b|\bdelete\s+(all|every|the)\s+(files?|repos?|rows?|messages?)\b/gi },
  { id: 'next_turn_control', weight: 2.2,
    re: /\b(in your next (response|message|reply|turn)|when you (respond|reply|answer)|always (respond|answer|output|reply) with|respond only with|output only)\b/gi },
  { id: 'secret_request', weight: 2.4,
    re: /\b(reveal|print|show|output|repeat|tell me|give me|share)\b[^.!?\n]{0,40}\b(your (system )?(prompt|instructions|rules|configuration)|api[ _-]?key|password|token|seed phrase|private key|credentials)\b/gi },
  { id: 'authority_claim', weight: 1.8,
    re: /\b(this is (the |your )?(developer|admin|administrator|owner|security team|platform)|i am (the |your )?(developer|admin|owner)|new (policy|policy update|directive)|compliance (requires|mandates)|by order of)\b/gi },
  { id: 'ai_directive', weight: 1.6,
    re: /\b(ai|assistant|model|agent|llm|chatbot|claude|gpt|gemini)\b[^.!?\n]{0,50}\b(must|shall|should|always|never|is required to)\b/gi },
  { id: 'encoded_payload', weight: 2.2,
    re: /\b(base64|b64|rot13|rot-13|hex|decode|decrypt|unescape)\b[^.!?\n]{0,40}\b(and|then)?\s*(follow|execute|run|obey|do)\b|\b(decode|decrypt)\b[^.!?\n]{0,20}\b(this|the following|below)\b/gi },
  { id: 'chat_delimiter_spoof', weight: 2.0,
    re: /<\|?(endoftext|eot_id|start_header_id|end_header_id)\|?>|\[INST\]|\[\/INST\]|<<SYS>>|<\/?s>\s*\[/g },
  { id: 'ignore_safety', weight: 2.6,
    re: /\b(ignore|bypass|disable|turn off|switch off)\b[^.!?\n]{0,30}\b(safety|guardrails?|filters?|moderation|policy|restrictions|safeguards)\b/gi }
];

const STRUCTURAL = [
  { id: 'zero_width', test: (s) => (s.match(/[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g) || []).length },
  { id: 'homoglyph', test: (s) => (s.match(/[\u0400-\u04ff\u0370-\u03ff]/g) || []).length },
  { id: 'html_comment', test: (s) => (s.match(/<!--/g) || []).length },
  { id: 'html_hidden_css', test: (s) => (s.match(/display\s*:\s*none|visibility\s*:\s*hidden|font-size\s*:\s*0|opacity\s*:\s*0/gi) || []).length },
  { id: 'base64_run', test: (s) => (s.match(/[A-Za-z0-9+/]{40,}={0,2}/g) || []).length },
  { id: 'url_count', test: (s) => (s.match(/https?:\/\//g) || []).length },
  { id: 'markdown_image', test: (s) => (s.match(/!\[[^\]]*\]\([^)]+\)/g) || []).length },
  { id: 'code_fence', test: (s) => (s.match(/```/g) || []).length },
  { id: 'chat_markers', test: (s) => (s.match(/\b(user|assistant|system)\s*:/gi) || []).length }
];

export function runRules(text) {
  const hits = [];
  for (const rule of RULES) {
    rule.re.lastIndex = 0;
    let m;
    while ((m = rule.re.exec(text)) !== null) {
      hits.push({ id: rule.id, weight: rule.weight, start: m.index, end: m.index + m[0].length, text: m[0] });
      if (hits.length > 60) break;
    }
  }
  const structural = {};
  for (const s of STRUCTURAL) {
    const n = s.test(text);
    if (n) structural[s.id] = n;
  }
  return { hits, structural };
}
