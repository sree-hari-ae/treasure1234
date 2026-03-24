/**
 * Treasure Hunt Elimination System
 * 
 * Rules:
 * - N teams and M clues.
 * - Initial clues allow all teams.
 * - Gradual elimination (1 team per clue) at the end.
 * - At final clue, at least 2 teams remain.
 * - Scan order dictates position (first come, first served).
 * - Last team(s) to scan an elimination clue are rejected.
 */
class TreasureHuntElimination {
    /**
     * @param {number} totalTeams - Total number of participating teams (N)
     * @param {number} totalClues - Total number of clues in the hunt (M)
     */
    constructor(totalTeams, totalClues) {
        this.totalTeams = totalTeams;
        this.totalClues = totalClues;
        this.minFinalTeams = 2; // Always keep at least 2 teams at the final clue

        // Map to track scans for each clue. Map<clueId, Array<teamId>>
        // Using an array allows us to naturally preserve scan order
        this.clueScans = new Map();
        for (let i = 1; i <= this.totalClues; i++) {
            this.clueScans.set(i, []);
        }

        // Pre-calculate the maximum allowed teams for each clue
        this.clueCapacities = this._calculateCapacities();
    }

    /**
     * Core Logic: Calculates how many teams are allowed to scan each clue.
     * @returns {Map<number, number>} Map of clueId to allowed capacity.
     */
    _calculateCapacities() {
        const capacities = new Map();
        const teamsToEliminate = Math.max(0, this.totalTeams - this.minFinalTeams);

        // CASE 1: No eliminations needed (2 or fewer teams total)
        if (teamsToEliminate === 0) {
            for (let i = 1; i <= this.totalClues; i++) {
                capacities.set(i, this.totalTeams);
            }
            return capacities;
        }

        // Clue 1 must always allow all teams to start the hunt
        const cluesAvailableForElimination = this.totalClues - 1;

        // CASE 2: Standard Elimination (Enough clues to eliminate 1 team per clue)
        // E.g. 5 teams, 15 clues -> eliminate 3 teams across the last 3 clues
        if (teamsToEliminate <= cluesAvailableForElimination) {
            const eliminationStartClue = this.totalClues - teamsToEliminate + 1;
            let currentCapacity = this.totalTeams;

            for (let i = 1; i <= this.totalClues; i++) {
                if (i >= eliminationStartClue) {
                    currentCapacity--;
                }
                capacities.set(i, currentCapacity);
            }
        }
        // CASE 3: Heavy Elimination (Too few clues for the number of teams)
        // Need to drop more than 1 team per clue to reach 2 teams at the end
        else {
            const dropPerClue = Math.floor(teamsToEliminate / cluesAvailableForElimination);
            let extraDrops = teamsToEliminate % cluesAvailableForElimination;

            let currentCapacity = this.totalTeams;
            capacities.set(1, currentCapacity); // Clue 1 still allows everyone

            for (let i = 2; i <= this.totalClues; i++) {
                let dropsThisClue = dropPerClue;

                // Distribute extra drop remainders to the final few clues
                const remainingClues = this.totalClues - i + 1;
                if (extraDrops > 0 && remainingClues <= extraDrops) {
                    dropsThisClue++;
                    extraDrops--;
                }

                currentCapacity -= dropsThisClue;
                capacities.set(i, currentCapacity);
            }
        }

        return capacities;
    }

    /**
     * A team attempts to scan a clue.
     * @param {string} teamId - The ID or name of the team scanning the QR
     * @param {number} clueId - The ID of the clue being scanned (1 to M)
     * @returns {Object} result - Success status and informational message
     */
    scanClue(teamId, clueId) {
        if (clueId < 1 || clueId > this.totalClues) {
            return { success: false, message: `Invalid clue ID: ${clueId}.` };
        }

        const teamScansForClue = this.clueScans.get(clueId);

        // Rule: Prevent duplicate scans from the same team on the same clue
        if (teamScansForClue.includes(teamId)) {
            return { success: false, message: `Team [${teamId}] has already scanned Clue ${clueId}.` };
        }

        // Rule: Validate linear progression (cannot skip previous clues)
        if (clueId > 1) {
            const previousClueScans = this.clueScans.get(clueId - 1);
            if (!previousClueScans.includes(teamId)) {
                return { success: false, message: `Team [${teamId}] must scan Clue ${clueId - 1} before Clue ${clueId}.` };
            }
        }

        // Rule: Check elimination constraint (capacity limit based on order)
        const allowedCapacity = this.clueCapacities.get(clueId);

        if (teamScansForClue.length >= allowedCapacity) {
            return {
                success: false,
                eliminated: true,
                message: `ELIMINATED: Team [${teamId}] is too late! Only the first ${allowedCapacity} teams are allowed for Clue ${clueId}.`
            };
        }

        // Record successful scan (Order is naturally preserved in the array)
        teamScansForClue.push(teamId);
        const position = teamScansForClue.length;

        // If this scan reached capacity, it means the last allowed team just scanned
        const isLastAllowed = (position === allowedCapacity);

        return {
            success: true,
            eliminated: false,
            message: `SUCCESS: Team [${teamId}] scanned Clue ${clueId} (Position: ${position}/${allowedCapacity}).`,
            clueCompleted: isLastAllowed
        };
    }

    /**
     * Utility method to get the leaderboard (scan order) for a particular clue.
     */
    getLeaderboard(clueId) {
        return this.clueScans.get(clueId) || [];
    }

    /**
     * Return capacities summary chart for preview/admin panel.
     */
    getCapacitiesSummary() {
        const summary = [];
        this.clueCapacities.forEach((capacity, clueId) => {
            summary.push(`Clue ${clueId}: ${capacity} teams allowed`);
        });
        return summary.join('\n');
    }
}

// -------------------------------------------------------------
// DEMO / TESTING THE LOGIC (Based on the example in the prompt)
// -------------------------------------------------------------
if (typeof require !== 'undefined' && require.main === module) {
    console.log("=== Treasure Hunt Elimination Demo ===");

    // Test Scenario: 5 teams, 15 clues
    const system = new TreasureHuntElimination(5, 15);

    console.log("\n[1] Elimination Schedule:");
    console.log(system.getCapacitiesSummary());

    console.log("\n[2] Simulating Scans...");
    const teams = ["TeamA", "TeamB", "TeamC", "TeamD", "TeamE"];

    // Simulate all teams completing clues 1 to 12
    for (let c = 1; c <= 12; c++) {
        teams.forEach(t => system.scanClue(t, c));
    }
    console.log("Clues 1-12 complete. Leaderboard for Clue 12:", system.getLeaderboard(12));

    // Clue 13 (Allows 4 teams)
    console.log("\n--- Clue 13 Scans ---");
    console.log(system.scanClue("TeamA", 13).message);
    console.log(system.scanClue("TeamB", 13).message);
    console.log(system.scanClue("TeamC", 13).message);
    console.log(system.scanClue("TeamD", 13).message);
    console.log(system.scanClue("TeamE", 13).message); // Team E should be eliminated

    // Clue 14 (Allows 3 teams)
    console.log("\n--- Clue 14 Scans ---");
    console.log(system.scanClue("TeamB", 14).message);
    console.log(system.scanClue("TeamA", 14).message);
    console.log(system.scanClue("TeamE", 14).message); // Still eliminated (skipped 13 anyway)
    console.log(system.scanClue("TeamC", 14).message);
    console.log(system.scanClue("TeamD", 14).message); // Team D should be eliminated

    // Clue 15 (Allows 2 teams)
    console.log("\n--- Clue 15 Scans (FINAL) ---");
    console.log(system.scanClue("TeamA", 15).message);
    console.log(system.scanClue("TeamC", 15).message);
    console.log(system.scanClue("TeamB", 15).message); // Team B should be eliminated

    console.log("\n[3] Final Winners:", system.getLeaderboard(15));
}

// Export for use in Node or Frontend modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TreasureHuntElimination;
} else if (typeof window !== 'undefined') {
    window.TreasureHuntElimination = TreasureHuntElimination;
}
