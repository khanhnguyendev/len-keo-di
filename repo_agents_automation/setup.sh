#!/bin/bash
set -e

echo "🔧 Agents Automation — Setup"
echo "────────────────────────────────────────────"

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "❌ python3 not found. Install Python 3.10+."
    exit 1
fi

# Check agent CLIs
MISSING=()
command -v gemini &> /dev/null || MISSING+=("gemini")
command -v codex &> /dev/null  || MISSING+=("codex")
command -v claude &> /dev/null || MISSING+=("claude")

if [ ${#MISSING[@]} -gt 0 ]; then
    echo "⚠️  Missing CLI tools: ${MISSING[*]}"
    echo "   Install them or set env vars:"
    echo "   ORCHESTRATOR_GEMINI_CMD, ORCHESTRATOR_CODEX_CMD, ORCHESTRATOR_CLAUDE_CMD"
    echo ""
fi

# Install dependencies
echo "📦 Installing Python dependencies..."
pip3 install rich

# Create directory structure
echo "📁 Creating directory structure..."
mkdir -p docs/{01-product,02-engineering,03-ux,04-reviews,prompts/{codex,gemini}}
mkdir -p config logs

# Copy .env if not exists
if [ ! -f .env ]; then
    cp .env.example .env 2>/dev/null || true
fi

# Init git if not already
if [ ! -d .git ]; then
    echo "🔨 Initializing git repository..."
    git init
    git add -A
    git commit -m "Initial commit: agents automation scaffold"
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "Quick start:"
echo "  1. Write your idea or run:"
echo "     python3 scripts/init_project.py --idea 'Your app idea here'"
echo ""
echo "  2. Review generated docs in docs/"
echo ""
echo "  3. Run phases:"
echo "     python3 scripts/run_phase.py --phase 1"
echo "     python3 scripts/run_all_phases.py"
