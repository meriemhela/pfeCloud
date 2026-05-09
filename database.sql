-- =============================================================
--  InfraCode – PostgreSQL Schema v2
--  Full Deployment Pipeline
-- =============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================
--  1. USERS 
-- =============================================================
CREATE TABLE IF NOT EXISTS users (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name     VARCHAR(120) NOT NULL,
    email         VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'user'
                    CHECK (role IN ('admin', 'user')),
    status        VARCHAR(20)  NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'inactive', 'suspended')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT users_email_unique UNIQUE (email)
);

CREATE INDEX IF NOT EXISTS idx_users_email  ON users (email);
CREATE INDEX IF NOT EXISTS idx_users_role   ON users (role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users (status);

-- =============================================================
--  2. USER CREDENTIALS
-- =============================================================
CREATE TABLE IF NOT EXISTS user_credentials (
    id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id              UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    password_hash        TEXT        NOT NULL,
    password_updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT user_credentials_user_unique UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_credentials_user_id ON user_credentials (user_id);

-- =============================================================
--  3. USER SESSIONS
-- =============================================================
CREATE TABLE IF NOT EXISTS user_sessions (
    id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token  TEXT        NOT NULL,
    ip_address     INET,
    user_agent     TEXT,
    expires_at     TIMESTAMPTZ NOT NULL,
    last_seen_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT user_sessions_token_unique UNIQUE (session_token)
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_token   ON user_sessions (session_token);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires ON user_sessions (expires_at);

-- =============================================================
--  4. USER LOGIN ATTEMPTS
-- =============================================================
CREATE TABLE IF NOT EXISTS user_login_attempts (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    email_attempted VARCHAR(255) NOT NULL,
    ip_address      INET,
    user_agent      TEXT,
    success         BOOLEAN     NOT NULL DEFAULT FALSE,
    failure_reason  VARCHAR(80),
    attempted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON user_login_attempts (email_attempted);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip    ON user_login_attempts (ip_address);
CREATE INDEX IF NOT EXISTS idx_login_attempts_time  ON user_login_attempts (attempted_at DESC);

-- =============================================================
--  5. TEMPLATE CATEGORIES
-- =============================================================
CREATE TABLE IF NOT EXISTS template_categories (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(80)  NOT NULL,
    slug        VARCHAR(80)  NOT NULL,
    icon_name   VARCHAR(60)  NOT NULL DEFAULT 'box',
    description TEXT,
    sort_order  INT          NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT template_categories_slug_unique UNIQUE (slug)
);

CREATE INDEX IF NOT EXISTS idx_template_categories_slug ON template_categories (slug);

-- =============================================================
--  6. TEMPLATES  (v2: added version_number)
-- =============================================================
CREATE TABLE IF NOT EXISTS templates (
    id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id      UUID         NOT NULL REFERENCES template_categories(id),
    name             VARCHAR(150) NOT NULL,
    description      TEXT,
    template_format  VARCHAR(20)  NOT NULL DEFAULT 'json'
                       CHECK (template_format IN ('json', 'yaml', 'ros')),
    content_json     JSONB        NOT NULL DEFAULT '{}',
    preview_text     TEXT,
    is_public        BOOLEAN      NOT NULL DEFAULT FALSE,
    version_number   INT          NOT NULL DEFAULT 1,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    deleted_at       TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_templates_user_id     ON templates (user_id)     WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_templates_category_id ON templates (category_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_templates_name        ON templates USING GIN (to_tsvector('english', name));
CREATE INDEX IF NOT EXISTS idx_templates_created_at  ON templates (created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_templates_content     ON templates USING GIN (content_json);

-- =============================================================
--  7. STACKS  (v2: added version_number)
-- =============================================================
CREATE TABLE IF NOT EXISTS stacks (
    id                  UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name                VARCHAR(150) NOT NULL,
    description         TEXT,
    status              VARCHAR(30)  NOT NULL DEFAULT 'draft'
                          CHECK (status IN ('draft', 'ready', 'deployed', 'failed')),
    configuration_json  JSONB        NOT NULL DEFAULT '{}',
    version_number      INT          NOT NULL DEFAULT 1,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stacks_user_id ON stacks (user_id);
CREATE INDEX IF NOT EXISTS idx_stacks_status  ON stacks (status);

-- =============================================================
--  8. TEMPLATE VERSIONS  (snapshot on every content_json change)
-- =============================================================
CREATE TABLE IF NOT EXISTS template_versions (
    id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id    UUID        NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
    version_number INT         NOT NULL,
    content_json   JSONB       NOT NULL,
    snapshot_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_template_versions_template_id ON template_versions (template_id, version_number DESC);

-- =============================================================
--  9. STACK VERSIONS  (snapshot on every configuration_json change)
-- =============================================================
CREATE TABLE IF NOT EXISTS stack_versions (
    id                 UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    stack_id           UUID        NOT NULL REFERENCES stacks(id) ON DELETE CASCADE,
    version_number     INT         NOT NULL,
    configuration_json JSONB       NOT NULL,
    snapshot_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stack_versions_stack_id ON stack_versions (stack_id, version_number DESC);

-- =============================================================
--  10. DEPLOYMENTS
-- =============================================================
CREATE TABLE IF NOT EXISTS deployments (
    id                      UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    stack_id                UUID        NOT NULL REFERENCES stacks(id) ON DELETE CASCADE,
    user_id                 UUID        NOT NULL REFERENCES users(id),
    status                  VARCHAR(30) NOT NULL DEFAULT 'pending'
                              CHECK (status IN (
                                'pending', 'pre_deploying', 'awaiting_upload',
                                'post_deploying', 'success', 'failed', 'rolled_back'
                              )),
    pre_deploy_duration_ms  INT,
    post_deploy_duration_ms INT,
    error_message           TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deployments_stack_id ON deployments (stack_id);
CREATE INDEX IF NOT EXISTS idx_deployments_user_id  ON deployments (user_id);
CREATE INDEX IF NOT EXISTS idx_deployments_status   ON deployments (status);

-- =============================================================
--  11. DEPLOYED RESOURCES
-- =============================================================
CREATE TABLE IF NOT EXISTS deployed_resources (
    id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    deployment_id    UUID        NOT NULL REFERENCES deployments(id) ON DELETE CASCADE,
    resource_type    VARCHAR(20) NOT NULL
                       CHECK (resource_type IN ('ecs', 'vpc', 'slb', 'rds', 'nat')),
    resource_name    VARCHAR(150),
    resource_id_cloud VARCHAR(255),
    private_ip       INET,
    public_ip        INET,
    ssh_port         INT,
    metadata_json    JSONB       NOT NULL DEFAULT '{}',
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deployed_resources_deployment_id ON deployed_resources (deployment_id);

-- =============================================================
--  12. UPLOADED FILES  (ROS output Excel, parsed post-deploy)
-- =============================================================
CREATE TABLE IF NOT EXISTS uploaded_files (
    id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    deployment_id     UUID        NOT NULL REFERENCES deployments(id) ON DELETE CASCADE,
    user_id           UUID        NOT NULL REFERENCES users(id),
    original_filename VARCHAR(255) NOT NULL,
    file_size_bytes   INT,
    parsed_data_json  JSONB       NOT NULL DEFAULT '{}',
    uploaded_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_uploaded_files_deployment_id ON uploaded_files (deployment_id);
CREATE INDEX IF NOT EXISTS idx_uploaded_files_user_id       ON uploaded_files (user_id);

-- =============================================================
--  13. ANSIBLE CONFIGURATIONS
-- =============================================================
CREATE TABLE IF NOT EXISTS ansible_configurations (
    id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    deployment_id         UUID        NOT NULL REFERENCES deployments(id) ON DELETE CASCADE,
    inventory_yaml        TEXT        NOT NULL,
    playbook_yaml         TEXT        NOT NULL,
    status                VARCHAR(20) NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('pending', 'running', 'success', 'failed')),
    execution_duration_ms INT,
    output_log            TEXT,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ansible_configurations_deployment_id ON ansible_configurations (deployment_id);

-- =============================================================
--  14. NOTIFICATIONS
-- =============================================================
CREATE TABLE IF NOT EXISTS notifications (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title       VARCHAR(200) NOT NULL,
    message     TEXT         NOT NULL,
    type        VARCHAR(30)  NOT NULL DEFAULT 'info'
                  CHECK (type IN ('info', 'success', 'warning', 'error')),
    is_read     BOOLEAN      NOT NULL DEFAULT FALSE,
    entity_type VARCHAR(50),
    entity_id   UUID,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications (user_id, is_read);

-- =============================================================
--  15. AUDIT LOGS
-- =============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID         REFERENCES users(id) ON DELETE SET NULL,
    action        VARCHAR(100) NOT NULL,
    entity_type   VARCHAR(50)  NOT NULL,
    entity_id     UUID,
    ip_address    INET,
    metadata_json JSONB        NOT NULL DEFAULT '{}',
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id     ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity      ON audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at  ON audit_logs (created_at DESC);

-- =============================================================
--  AUTO-UPDATE updated_at TRIGGER FUNCTION
-- =============================================================
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER set_updated_at_users
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_user_credentials
    BEFORE UPDATE ON user_credentials
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_templates
    BEFORE UPDATE ON templates
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_stacks
    BEFORE UPDATE ON stacks
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_deployments
    BEFORE UPDATE ON deployments
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE OR REPLACE TRIGGER set_updated_at_ansible_configurations
    BEFORE UPDATE ON ansible_configurations
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- =============================================================
--  AUTO-VERSION TRIGGERS
-- =============================================================
CREATE OR REPLACE FUNCTION auto_version_templates_fn()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.content_json IS DISTINCT FROM OLD.content_json THEN
        INSERT INTO template_versions (template_id, version_number, content_json)
        VALUES (OLD.id, OLD.version_number, OLD.content_json);
        NEW.version_number := OLD.version_number + 1;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER auto_version_templates
    BEFORE UPDATE ON templates
    FOR EACH ROW EXECUTE FUNCTION auto_version_templates_fn();

CREATE OR REPLACE FUNCTION auto_version_stacks_fn()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.configuration_json IS DISTINCT FROM OLD.configuration_json THEN
        INSERT INTO stack_versions (stack_id, version_number, configuration_json)
        VALUES (OLD.id, OLD.version_number, OLD.configuration_json);
        NEW.version_number := OLD.version_number + 1;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER auto_version_stacks
    BEFORE UPDATE ON stacks
    FOR EACH ROW EXECUTE FUNCTION auto_version_stacks_fn();

-- =============================================================
--  SEED DATA – Template Categories
-- =============================================================
INSERT INTO template_categories (id, name, slug, icon_name, description, sort_order) VALUES
    (gen_random_uuid(), 'Compute',     'compute',     'cpu',       'Virtual machines, containers and auto-scaling groups', 1),
    (gen_random_uuid(), 'Network',     'network',     'network',   'VPC, load balancers, DNS and connectivity resources',   2),
    (gen_random_uuid(), 'Storage',     'storage',     'database',  'Object storage, file systems and block volumes',        3),
    (gen_random_uuid(), 'Security',    'security',    'shield',    'Security groups, IAM policies and firewall rules',      4),
    (gen_random_uuid(), 'Web Service', 'web-service', 'globe',     'Web applications, API gateways and CDN configuration',  5)
ON CONFLICT (slug) DO NOTHING;

-- =============================================================
--  SEED DATA – Demo admin user  (password: Admin@1234)
-- =============================================================
DO $$
DECLARE
    v_user_id UUID := gen_random_uuid();
BEGIN
    INSERT INTO users (id, full_name, email, role, status)
    VALUES (v_user_id, 'Admin InfraCode', 'admin@infracode.io', 'admin', 'active')
    ON CONFLICT (email) DO NOTHING;

    IF FOUND THEN
        INSERT INTO user_credentials (user_id, password_hash)
        VALUES (
            v_user_id,
            '$2b$12$cEjytomHQ.0fMIUXaga1i.Rs4sCUo7miDipGCuFd8pks..Axq5TBu'
        );
    END IF;
END $$;
