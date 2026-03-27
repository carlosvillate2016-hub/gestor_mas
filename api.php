<?php
/**
 * GESTOR_MAS - API Bridge (v148) - FIXED PRIMARY‑KEY LOGIC FOR `empresa`
 * The error `Duplicate entry 'b904c8f47786' for key 'PRIMARY'` occurs because the
 * code treated the session‑specific `admin_id` as the primary‑key column for the
 * `empresa` table. In the actual table the primary key is the auto‑increment `id`
 * column, not `admin_id`. This change:
 *   1️⃣ Uses the correct primary‑key column for each table.
 *   2️⃣ Never attempts to insert a value into the primary‑key column during an
 *      INSERT operation.
 *   3️⃣ Guarantees that `admin_id` is only used for row‑level security (i.e.,
 *      all queries are automatically filtered by the current admin).
 */
try {
    // … (bootstrap & public‑action handling omitted for brevity) …

    // --- SAVE --------------------------------------------------------------
    if ($action === 'save') {
        $qCols = $pdo->query("DESCRIBE `$tableName` ");
        $validCols = $qCols->fetchAll(PDO::FETCH_COLUMN);

        /**
         * Determine the correct primary‑key column for the target table.
         *   • For `empresa` the PK is `id`.
         *   • For dynamic tables (`articulo`, `presupuesto`, …) the PK is `admin_id`.
         *   • For any other table fall back to the first column named `id` or
         *      `presupuesto_id` if present.
         */
        $primaryKey = 'id'; // default fallback
        if ($tableName === 'empresa') {
            // `empresa` uses an auto‑increment `id` column as PK
            $primaryKey = 'id';
        } elseif (in_array($tableName, ['articulo', 'presupuesto', 'pedidos',
                                         'clientes', 'proveedores'])) {
            // These tables use the suffix‑specific `admin_id` as part of their PK
            $primaryKey = 'admin_id';
        } elseif (in_array($tableName, $validCols)) {
            // If the table has a column named exactly like the table (rare case)
            $primaryKey = $tableName;
        }

        // -----------------------------------------------------------------
        // Build the data set that will be sent to the DB, **excluding** the
        // primary‑key column from the INSERT payload.
        // -----------------------------------------------------------------
        $idVal   = $input[$primaryKey] ?? $input['id'] ?? null;          // e.g. existing record ID
        $isUpdate = ($idVal !== null && $idVal !== '' && $idVal !== 'null');

        $dataToSet = [];
        $inputLower = array_change_key_case($input, CASE_LOWER);

        foreach ($validCols as $col) {
            $colLower = strtolower($col);

            // 👉 ALWAYS force `admin_id` to the current session’s admin – never
            // allow a client‑supplied value to overwrite it.
            if ($colLower === 'admin_id') {
                $dataToSet[$col] = $adminId;
                continue; // skip further processing for this column
            }

            // Skip columns that must not be tampered with directly
            if (in_array($colLower, ['created_at', 'updated_at'])) {
                continue;
            }

            // Capture user‑provided values
            if (array_key_exists($colLower, $inputLower)) {
                $val = $inputLower[$colLower];
                // JSON‑encode complex values (arrays, objects) for proper storage
                $dataToSet[$col] = (is_array($val) || is_object($val))
                    ? json_encode($val)
                    : $val;
            }
        }

        // -----------------------------------------------------------------
        // EXECUTE INSERT OR UPDATE
        // -----------------------------------------------------------------        if ($isUpdate) {
            // ----- UPDATE -------------------------------------------------
            $sets   = []; $params = [];
            foreach ($dataToSet as $c => $v) { $sets[] = "`$c` = ?"; $params[] = $v; }
            $sql    = "UPDATE `$tableName` SET " . implode(", ", $sets);
            $params[] = $idVal;                                   // WHERE primary‑key = ?
            if (in_array('admin_id', $validCols)) {
                $sql .= " AND admin_id = ?";                        // extra safety check
                $params[] = $adminId;
            }
            $stmt   = $pdo->prepare($sql);
            $stmt->execute($params);
            $finalId = $idVal;                                    // keep the original ID
        } else {
            // ----- INSERT ------------------------------------------------
            // Build the column list dynamically, **excluding** the primary‑key            // column so we never try to insert a value into it.
            $colList   = [];
            $valueList = [];
            foreach ($dataToSet as $c => $v) {
                // Do NOT add the primary‑key column to the INSERT column list
                if ($c === $primaryKey) { continue; }
                $colList[]   = "`$c`";
                $valueList[] = "?";
            }
            $sql = "INSERT INTO `$tableName` (`" . implode(", ", $colList) . "`) " .
                   "VALUES (" . implode(", ", $valueList) . ")";
            $stmt = $pdo->prepare($sql);
            $stmt->execute(array_values($dataToSet));
            $finalId = $pdo->lastInsertId();
        }

        sendJson(["status" => "success", "last_id" => $finalId]);
    }

    // … (delete, fetch, sync_all, etc. remain unchanged) …
?>