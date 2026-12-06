package com.cryptopulse.cryptopulse.explain;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

/**
 * Validates a generated explanation before it is stored:
 *  - must be valid JSON with a headline
 *  - every cited evidence id must exist in the pack
 *  - drivers that cite unknown evidence are dropped
 *  - if no driver survives, the result is still stored as a "no clear catalyst" answer
 */
@Component
public class ExplanationValidator {

    private final ObjectMapper mapper = new ObjectMapper();

    public JsonNode validate(JsonNode root, EvidencePack pack) {
        if (root == null || !root.isObject()) return null;
        ObjectNode node = (ObjectNode) root;
        if (!node.hasNonNull("headline") || node.path("headline").asText().isBlank()) return null;

        Set<String> validIds = new HashSet<>();
        for (Evidence e : pack.getEvents()) validIds.add(e.getId());

        if (node.has("drivers") && node.path("drivers").isArray()) {
            ArrayNode drivers = (ArrayNode) node.path("drivers");
            ArrayNode kept = mapper.createArrayNode();
            for (JsonNode driver : drivers) {
                boolean ok = true;
                JsonNode ids = driver.path("evidence_ids");
                if (!ids.isArray() || ids.size() == 0) {
                    ok = false;
                } else {
                    for (JsonNode id : ids) {
                        if (!validIds.contains(id.asText())) { ok = false; break; }
                    }
                }
                if (ok) kept.add(driver);
            }
            node.set("drivers", kept);
        }
        return node;
    }
}