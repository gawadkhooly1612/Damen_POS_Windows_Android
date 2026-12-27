from pathlib import Path

from platformdirs import user_data_dir

APP_NAME = "Damen POS Manager Pro"
APP_AUTHOR = "Damen"
APP_VERSION = "0.1.0"

# platformdirs returns a string; convert it to Path before joining file names.
DATA_DIR = Path(user_data_dir(APP_NAME, APP_AUTHOR, roaming=False))
DATABASE_PATH = DATA_DIR / "damen_pos.sqlite3"
