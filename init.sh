#!/usr/bin/env bash

# 1. Enforcement: Must be sourced
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    echo "Error: This script must be sourced to modify your shell environment."
    echo "Usage: source ./init.sh"
    exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENV_DIR="$SCRIPT_DIR/venv"
REQUIREMENTS="$SCRIPT_DIR/requirements.txt"

# 2. Setup/Creation
if [ ! -d "$VENV_DIR" ]; then
    echo "Creating virtual environment..."
    python3 -m venv "$VENV_DIR"
fi

# 3. Activation Check
# If VIRTUAL_ENV is already set and matches our target, we skip sourcing
if [[ "$VIRTUAL_ENV" != "$VENV_DIR" ]]; then
    echo "Activating environment..."
    source "$VENV_DIR/bin/activate"
else
    echo "Environment already active: $VIRTUAL_ENV"
fi

# 4. Dependency Sync (Always runs)
if [ -f "$REQUIREMENTS" ]; then
    echo "Verifying dependencies..."
    # --quiet hides the "Requirement already satisfied" messages 
    # but still installs what is missing.
    pip install -r "$REQUIREMENTS" --quiet --disable-pip-version-check
    
    if [ $? -eq 0 ]; then
        echo "Dependencies are up to date."
    else
        echo "Error: Failed to install dependencies."
    fi
else
    echo "Note: requirements.txt not found."
fi

echo "Ready. Type 'deactivate' to exit."