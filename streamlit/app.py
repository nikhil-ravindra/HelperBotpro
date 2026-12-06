"""HelperBot on Streamlit.

The app itself is the React build in ./static (made by `npm run build:streamlit`
in ../frontend). Streamlit serves those files and shows them full screen. Everything
runs in the browser: data stays in that browser's local storage, so open the elder
app and the family dashboard in two tabs to watch them stay in step.
"""
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(page_title="HelperBot", page_icon="🐦", layout="wide", initial_sidebar_state="collapsed")

INDEX = Path(__file__).parent / "static" / "index.html"
if not INDEX.exists():
    st.error("The app files are missing. Run `npm run build:streamlit` in the frontend folder first.")
    st.stop()

# Hide Streamlit's own chrome so the app takes the whole screen
st.markdown(
    """
    <style>
      header[data-testid="stHeader"], footer, #MainMenu {display: none !important;}
      .block-container {padding: 0 !important; max-width: 100% !important;}
      iframe {border: 0; display: block;}
    </style>
    """,
    unsafe_allow_html=True,
)

components.html(
    """
    <iframe src="/app/static/index.html" title="HelperBot"
            allow="microphone; autoplay; geolocation; clipboard-write"
            style="width:100%; height:100vh; border:0;"></iframe>
    <style>html,body{margin:0;height:100%;overflow:hidden}</style>
    """,
    height=900,
    scrolling=False,
)
st.markdown(
    '<p style="text-align:center;margin:0 0 8px"><a href="/app/static/index.html" target="_blank">Open full screen in a new tab</a></p>',
    unsafe_allow_html=True,
)
