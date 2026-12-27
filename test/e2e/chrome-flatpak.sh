#!/bin/sh
# Avvia per i test il Chrome installato con Flatpak. Il permesso su /tmp vale solo per questo avvio:
# lì Playwright crea il profilo temporaneo e i file scaricati.
exec flatpak run --filesystem=/tmp com.google.Chrome "$@"
