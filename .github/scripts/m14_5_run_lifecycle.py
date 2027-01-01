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

overall_ok = True
for case_id, method in CASES:
    print(f"=== Running {case_id}: {method} ===", flush=True)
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

log_path = EVIDENCE / "lifecycle-logcat.txt"
with log_path.open("w") as output:
    subprocess.run(["adb", "logcat", "-d", "-v", "threadtime"], stdout=output, stderr=subprocess.STDOUT, check=False)

print("=== Final exact-selection summary ===", flush=True)
print(f"Approved cases: {len(CASES)}; overall_ok={overall_ok}", flush=True)
sys.exit(0 if overall_ok else 1)
