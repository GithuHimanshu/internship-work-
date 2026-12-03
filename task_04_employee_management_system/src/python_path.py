from pathlib import Path

# Current Python file
Path(__file__)

# Absolute path
Path(__file__).resolve()

# Current file's parent directory
Path(__file__).resolve().parent

# Go two levels up
Path(__file__).resolve().parent.parent

# Join paths
Path("data") / "employee.json"

# Check whether path exists
Path("data/employee.json").exists()

# Get file name
Path("data/employee.json").name

# Get extension
Path("data/employee.json").suffix

# Get parent directory
Path("data/employee.json").parent

# Create directory
Path("data").mkdir(exist_ok=True)

# Read text
Path("employee.txt").read_text()

# Write text
Path("employee.txt").write_text("Hello")