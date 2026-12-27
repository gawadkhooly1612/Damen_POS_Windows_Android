from platformdirs import user_data_dir

APP_NAME = "Damen POS Manager Pro"
APP_AUTHOR = "Damen"
APP_VERSION = "0.1.0"
DATA_DIR = user_data_dir(APP_NAME, APP_AUTHOR, roaming=False)
DATABASE_PATH = DATA_DIR / "damen_pos.sqlite3"
