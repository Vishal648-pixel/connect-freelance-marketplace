"""Exercise the EC2 release script without Docker, credentials, or a live host."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest


SCRIPT = Path(__file__).resolve().parents[1] / "deploy-ec2.sh"
CURRENT = "a" * 40
PREVIOUS = "b" * 40


class DeploymentTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.home = Path(self.temp.name)
        self.release = self.home / "connect-deploy" / "releases" / CURRENT
        self.release.mkdir(parents=True)
        settings = self.home / "connect-freelance-marketplace"
        settings.mkdir()
        (settings / ".env.ec2.local").write_text("TEST_ONLY=true\n")
        self.marker = self.home / "connect-deploy" / "current-release"
        self.log = self.home / "commands"
        binaries = self.home / "bin"
        binaries.mkdir()
        docker = binaries / "docker"
        docker.write_text('''#!/usr/bin/env bash
set -eu
printf '%s|%s|%s\n' "$WEB_IMAGE" "$PWD" "$*" >> "$COMMAND_LOG"
case " $* " in
  *" build "*) exit "${BUILD_EXIT:-0}" ;;
  *" exec "*) exit "${HEALTH_EXIT:-0}" ;;
  *" up "*) exit "${UP_EXIT:-0}" ;;
esac
''')
        docker.chmod(0o700)
        sleep = binaries / "sleep"
        sleep.write_text("#!/usr/bin/env bash\nexit 0\n")
        sleep.chmod(0o700)
        self.env = {
            **os.environ,
            "HOME": str(self.home),
            "PATH": f"{binaries}:{os.environ['PATH']}",
            "COMMAND_LOG": str(self.log),
        }

    def run_deploy(self, revision=CURRENT, **overrides):
        return subprocess.run(
            ["bash", str(SCRIPT), revision], cwd=self.release,
            env={**self.env, **overrides}, capture_output=True, text=True,
            timeout=20,
        )

    def previous_release(self):
        (self.home / "connect-deploy" / "releases" / PREVIOUS).mkdir()
        self.marker.write_text(PREVIOUS + "\n")

    def test_invalid_revision_never_runs_docker(self):
        result = self.run_deploy("main;echo unsafe")
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse(self.log.exists())

    def test_missing_runtime_settings_never_runs_docker(self):
        (self.home / "connect-freelance-marketplace" / ".env.ec2.local").unlink()
        result = self.run_deploy()
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse(self.log.exists())

    def test_build_failure_keeps_existing_release(self):
        self.previous_release()
        result = self.run_deploy(BUILD_EXIT="1")
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(self.marker.read_text().strip(), PREVIOUS)
        self.assertNotIn(" up ", self.log.read_text())

    def test_success_checks_both_services_and_records_revision(self):
        result = self.run_deploy()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.marker.read_text().strip(), CURRENT)
        calls = self.log.read_text()
        self.assertIn("exec -T web", calls)
        self.assertIn("exec -T api", calls)
        self.assertIn("--project-name connect --env-file", calls)
        self.assertIn(f"connect-web:{CURRENT}", calls)

    def test_failed_readiness_restores_previous_images(self):
        self.previous_release()
        result = self.run_deploy(HEALTH_EXIT="1")
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(self.marker.read_text().strip(), PREVIOUS)
        last_call = self.log.read_text().splitlines()[-1]
        self.assertIn(f"connect-web:{PREVIOUS}", last_call)
        self.assertIn(f"/releases/{PREVIOUS}", last_call)
        self.assertIn("up -d --no-build", last_call)

    def test_first_failed_deployment_does_not_mark_success(self):
        result = self.run_deploy(HEALTH_EXIT="1")
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse(self.marker.exists())


if __name__ == "__main__":
    unittest.main()