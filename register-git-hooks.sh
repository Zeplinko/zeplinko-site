#!/bin/sh

# Points Git at the hooks in .githooks. Unlike copying them into .git/hooks,
# this also works in a git worktree, where .git is a file. Outside a Git
# checkout there is nothing to register.
if git rev-parse --git-dir > /dev/null 2>&1; then
  git config core.hooksPath .githooks
fi
