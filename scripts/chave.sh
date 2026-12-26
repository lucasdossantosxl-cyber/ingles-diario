#!/bin/sh
# Cria uma chave de assinatura sem precisar de Java e mostra SHA-1 e SHA-256 para o Firebase.
# Uso: sh scripts/chave.sh debug     ou     sh scripts/chave.sh release
set -eu
tipo=${1:-debug}; saida="android/app/$tipo.keystore"
[ -e "$saida" ] && { echo "Já existe: $saida. Não vou apagar."; exit 1; }
if [ "$tipo" = debug ]; then nome=androiddebugkey; export SENHA=android
else nome=ingles; printf 'Crie uma senha (guarde em um gerenciador de senhas): '; stty -echo; read -r SENHA; stty echo; echo; export SENHA; [ ${#SENHA} -ge 12 ] || { echo 'Use pelo menos 12 caracteres.'; exit 1; }; fi
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT; umask 077
openssl req -x509 -newkey rsa:2048 -nodes -days 10950 -subj "/CN=Ingles de hoje $tipo" -keyout "$tmp/k" -out "$tmp/c" 2>/dev/null
openssl pkcs12 -export -name "$nome" -inkey "$tmp/k" -in "$tmp/c" -passout env:SENHA -out "$saida"
openssl x509 -in "$tmp/c" -noout -fingerprint -sha1; openssl x509 -in "$tmp/c" -noout -fingerprint -sha256
echo "Pronto: $saida (o Git ignora este arquivo). Guarde uma cópia: sem a chave de release não dá para atualizar o app."
