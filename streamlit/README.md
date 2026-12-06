# HelperBot on Streamlit

`app.py` shows the React app (the prebuilt files in `static/`) full screen.

Run locally:

    pip install -r requirements.txt
    streamlit run app.py

Rebuild the app files after changing the frontend:

    cd ../frontend
    VITE_HASH_ROUTER=1 npm run build:streamlit      (PowerShell: $env:VITE_HASH_ROUTER=1; npm run build:streamlit)

Deploy on Streamlit Community Cloud: push this repo to GitHub, then in share.streamlit.io choose
the repo, branch, and main file `streamlit/app.py`. The `static/` folder must be committed.
