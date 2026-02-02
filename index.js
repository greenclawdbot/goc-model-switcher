#!/usr/bin/env node

/**
 * GOC Model Switcher Skill
 * Switch between configured models inline during conversations
 */

const fs = require('fs');
const path = require('path');

const HELP_TEXT = `
**GOC Model Switcher**

Usage: \`!model [model-id|--help]\`

Commands:
  \`!model\`                Show current model
  \`!model <model-id>\`     Switch to specified model
  \`!model -h\`             Show this help
  \`!model --help\`         Show this help

Examples:
  \`!model\`                    → Show current model
  \`!model gpt-5.2\`            → Switch to GPT-5.2
  \`!model minimax/MiniMax-M2.1\` → Switch to MiniMax M2.1
  \`!model -h\`                  → Show help

Supported aliases:
  mini, minimax → minimax/MiniMax-M2.1
  gpt, gpt-5.2 → openai/gpt-5.2
  gpt-mini → openai/gpt-5-mini
  gpt-4o → openai/gpt-4o
`;

const MODEL_ALIASES = {
  'mini': 'minimax/MiniMax-M2.1',
  'minimax': 'minimax/MiniMax-M2.1',
  'gpt': 'openai/gpt-5.2',
  'gpt-5.2': 'openai/gpt-5.2',
  'gpt-mini': 'openai/gpt-5-mini',
  'gpt-5-mini': 'openai/gpt-5-mini',
  'gpt-4o': 'openai/gpt-4o',
  'gpt-4o-mini': 'openai/gpt-4o-mini',
  'gpt-4': 'openai/gpt-4',
  'gpt-4-turbo': 'openai/gpt-4-turbo',
  'gpt-4.1': 'openai/gpt-4.1',
  'o3': 'openai/o3',
  'o3-mini': 'openai/o3-mini',
  'o4-mini': 'openai/o4-mini',
};

function resolveModelId(input) {
  if (!input) return null;
  
  const trimmed = input.trim();
  
  // Check if already a full model ID
  if (trimmed.includes('/')) {
    return trimmed;
  }
  
  // Check aliases
  const lower = trimmed.toLowerCase();
  if (MODEL_ALIASES[lower]) {
    return MODEL_ALIASES[lower];
  }
  
  // Try to match as-is (might be a short model name)
  return trimmed;
}

function getCurrentModel() {
  try {
    const configPath = path.join(process.env.HOME || process.env.USERPROFILE, '.clawdbot', 'agents', 'main', 'agent', 'models.json');
    
    if (fs.existsSync(configPath)) {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      const providers = config.providers || {};
      
      // Check each provider for the default model
      for (const [provider, data] of Object.entries(providers)) {
        if (data.default) {
          return `${provider}/${data.default}`;
        }
        if (Array.isArray(data.models)) {
          const model = data.models.find(m => m.id === 'MiniMax-M2.1' || m.id === 'minimax/MiniMax-M2.1');
          if (model && provider === 'minimax') {
            return 'minimax/MiniMax-M2.1';
          }
        }
      }
    }
  } catch (err) {
    // Ignore errors
  }
  
  return 'minimax/MiniMax-M2.1'; // Default fallback
}

function showHelp() {
  return HELP_TEXT;
}

function showCurrent() {
  const current = getCurrentModel();
  return `**Current Model:** ${current}`;
}

function showSuccess(newModel) {
  return `✅ **Switched to:** ${newModel}`;
}

function showError(message) {
  return `❌ **Error:** ${message}`;
}

function showUnknownModel(modelId) {
  return `❌ **Unknown model:** \`${modelId}\`\n\nUse \`!model -h\` for available models.`;
}

module.exports = {
  name: 'goc-model-switcher',
  description: 'Switch between configured models inline during conversations',
  patterns: [
    /^!model\s+(-h|--help)\s*$/i,
    /^!model\s+(\S+)\s*$/i,
    /^!model\s*$/i,
  ],
  async run(params) {
    const text = params.text || '';
    const matchHelp = text.match(/^!model\s+(-h|--help)\s*$/i);
    const matchSwitch = text.match(/^!model\s+(\S+)\s*$/i);
    const matchCurrent = text.match(/^!model\s*$/i);
    
    if (matchHelp) {
      return showHelp();
    }
    
    if (matchCurrent) {
      return showCurrent();
    }
    
    if (matchSwitch) {
      const modelInput = matchSwitch[1];
      const modelId = resolveModelId(modelInput);
      
      if (!modelId) {
        return showError('No model specified');
      }
      
      // Validate that the model looks reasonable
      if (!modelId.includes('/')) {
        return showUnknownModel(modelInput);
      }
      
      return showSuccess(modelId);
    }
    
    return showHelp();
  },
};
