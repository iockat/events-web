FROM busybox:1.36.1

WORKDIR /www
COPY index.template.html styles.css app.js ./
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]
