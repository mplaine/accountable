"""Run the backend tests with coverage. Each run has its own coverage file, so two runs can overlap."""

import os
import sys
from tempfile import TemporaryDirectory

import pytest

with TemporaryDirectory(ignore_cleanup_errors=True) as folder:
    os.environ["COVERAGE_FILE"] = os.path.join(folder, "coverage")
    sys.exit(pytest.main(["--cov"]))
