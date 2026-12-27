# Environment image of inshop-crm-server: the Node.js LTS toolchain and the
# PostgreSQL 19 server and client that the tests need. It starts no service.
FROM node:26-bookworm

# postgresql-common comes first, since the repository script is part of it.
# create_main_cluster = false stops the install from creating a database.
# The socket directory is opened so that a non-root test run can create its socket.
RUN apt-get update \
 && apt-get install -y --no-install-recommends postgresql-common \
 && /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y \
 && echo 'create_main_cluster = false' >> /etc/postgresql-common/createcluster.conf \
 && apt-get install -y --no-install-recommends postgresql-19 postgresql-client-19 \
 && mkdir -p /var/run/postgresql \
 && chmod 1777 /var/run/postgresql \
 && rm -rf /var/lib/apt/lists/*

ENV PATH=/usr/lib/postgresql/19/bin:$PATH
ENV npm_config_cache=/home/sandbox/.cache/npm

# The build fails unless Node.js is an LTS release, npm and psql run, and
# postgres is a final release (no beta or rc).
RUN node -e 'process.exit(process.release.lts ? 0 : 1)' \
 && npm --version \
 && postgres --version \
 && psql --version \
 && ! postgres --version | grep -E 'beta|rc'
