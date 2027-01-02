#!/usr/bin/env python3
"""Run the five approved M14.5 lifecycle tests one at a time and validate XML evidence."""
from pathlib import Path
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET

ROOT = Path.cwd()
TEST_CLASS = "in.mobilefreedom.toolkit.M14MediaStorePermissionLifecycleInstrumentedTest"
CASES = [
    ("MP01", "MP01_noMediaPermissionCannotReadNonOwnedImageOrVideo"),
    ("MP02", "MP02_grantImagesPermissionAllowsImageReadOnly"),
    ("MP03", "MP03_revokingImagesPermissionRemovesPreviouslyGrantedImageAccess"),
    ("MP05", "MP05_imageAndVideoPermissionsAreIndependent"),
    ("MP06", "MP06_regrantAfterRevocationRestoresImageAccessWithoutStaleFailure"),
]
EVIDENCE = ROOT / "m14-5-lifecycle-evidence"
RESULTS = ROOT / "app/build/outputs/androidTest-results/connected"
REPORTS = ROOT / "app/build/reports/androidTests/connected"

for path in (ROOT / "app/build/outputs/androidTest-results", ROOT / "app/build/reports/androidTests", EVIDENCE):
    if path.exists():
        shutil.rmtree(path)
EVIDENCE.mkdir(parents=True)

# Preserve the actual AGP merged-manifest output before any instrumentation run.
manifest_dir = EVIDENCE / "manifest-audit"
manifest_dir.mkdir(parents=True)
manifest_index = manifest_dir / "candidates.txt"
with manifest_index.open("w") as index:
    candidates = sorted((ROOT / "app/build/intermediates").rglob("AndroidManifest.xml"))
    for number, source in enumerate(candidates, start=1):
        relative = source.relative_to(ROOT / "app/build/intermediates")
        destination = manifest_dir / f"{number:03d}" / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, destination)
        content = source.read_text(errors="replace")
        permissions = [line.strip() for line in content.splitlines()
                       if "uses-permission" in line or "READ_MEDIA_" in line]
        index.write(f"{source}: {permissions}\\n")
if not candidates:
    manifest_index.write_text("No AndroidManifest.xml candidates found under app/build/intermediates.\\n")

def capture_device_evidence(case_dir):
    commands = {
        "logcat.txt": ["adb", "logcat", "-d", "-v", "threadtime"],
        "activity-exit-info.txt": ["adb", "shell", "dumpsys", "activity", "exit-info", "in.mobilefreedom.toolkit"],
        "package-dump.txt": ["adb", "shell", "dumpsys", "package", "in.mobilefreedom.toolkit"],
        "appops.txt": ["adb", "shell", "cmd", "appops", "get", "in.mobilefreedom.toolkit"],
        "adb-state.txt": ["adb", "get-state"],
    }
    for filename, command in commands.items():
        with (case_dir / filename).open("w") as output:
            subprocess.run(command, stdout=output, stderr=subprocess.STDOUT, check=False)

overall_ok = True
for case_id, method in CASES:
    print(f"=== Running {case_id}: {method} ===", flush=True)
    subprocess.run(["adb", "logcat", "-c"], stdout=subprocess.DEVNULL,
                   stderr=subprocess.DEVNULL, check=False)
    for stale in (ROOT / "app/build/outputs/androidTest-results/connected", ROOT / "app/build/reports/androidTests/connected"):
        if stale.exists():
            shutil.rmtree(stale)
    command = [
        "./gradlew", "--no-daemon", "--no-parallel", "--max-workers=1",
        ":app:connectedDebugAndroidTest",
        f"-Pandroid.testInstrumentationRunnerArguments.class={TEST_CLASS}#{method}",
    ]
    completed = subprocess.run(command, cwd=ROOT)
    case_dir = EVIDENCE / case_id
    case_dir.mkdir()
    capture_device_evidence(case_dir)
    for source, name in ((RESULTS, "results"), (REPORTS, "reports")):
        if source.exists():
            shutil.copytree(source, case_dir / name)
    xml_files = list((case_dir / "results").rglob("*.xml")) if (case_dir / "results").exists() else []
    testcases = []
    for xml_file in xml_files:
        try:
            testcases.extend(ET.parse(xml_file).getroot().iter("testcase"))
        except ET.ParseError:
            pass
    print(f"{case_id}: gradle_exit={completed.returncode}; testcases={[(c.get('classname'), c.get('name')) for c in testcases]}", flush=True)
    exact = (
        completed.returncode == 0
        and len(testcases) == 1
        and testcases[0].get("classname") == TEST_CLASS
        and testcases[0].get("name") == method
        and all(testcases[0].find(tag) is None for tag in ("failure", "error", "skipped"))
    )
    if not exact:
        overall_ok = False
        print(f"ERROR: {case_id} did not produce exactly one clean expected testcase.", flush=True)

print("=== Final exact-selection summary ===", flush=True)
print(f"Approved cases: {len(CASES)}; overall_ok={overall_ok}", flush=True)
sys.exit(0 if overall_ok else 1)
