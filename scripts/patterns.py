"""Shared indicators. Report categories only, never matched text."""
patterns = {
    'private key': r'-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----',
    'token format': r'\b(?:gh[pousr]_[\w]{30,}|github_pat_[\w]{35,}|(?:AKIA|ASIA)[A-Z0-9]{16}|sk-[A-Za-z0-9_-]{25,}|npm_[A-Za-z0-9]{30,}|xox[baprs]-[\w-]{18,})',
    'literal credential': r'''(?i)\b(?:password|api[_-]?key|access[_-]?token|secret)\s*[:=]\s*["'][^"'\n]{8,}''',
    'embedded login': r'://[^/\s:@]+:[^/\s@]+@',
    'email': r'[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}\b',
    'local path': r'/(?:workspace|home|Users|private/tmp|opt/[^/]+|tmp)/[\w.-]+|[A-Z]:\\Users\\',
    'private network': r'\b(?:192\.168|10\.\d+|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+\b',
}
