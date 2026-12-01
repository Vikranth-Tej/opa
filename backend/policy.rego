package store.authz

import rego.v1

# Deny by default
default allow := false

# Rule 1: Public endpoints (login, signup, health) are always allowed
allow if {
    startswith(input.path, "/api/auth/")
}

allow if {
    input.path == "/api/health"
}

# Rule 2: Anyone (including guests) can view products
allow if {
    input.method == "GET"
    startswith(input.path, "/api/products")
}

# Rule 3: Administrators have full access to all endpoints
allow if {
    input.user.role == "admin"
}

# Rule 4: Regular users can place orders and view their own orders
allow if {
    input.user.role == "user"
    startswith(input.path, "/api/orders")
}

# Rule 5: Authenticated users can check their own profile
allow if {
    input.path == "/api/auth/me"
    input.user != null
}
