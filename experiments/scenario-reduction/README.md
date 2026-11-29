# Scenario Reduction Lab (experimental)

Independent static browser workspace. No changes to existing model packages, registry, or shared stylesheet. The home navigation link is the only site integration. Remove this directory, the navigation link, and the two workflow steps/path to uninstall.

## Sources and assumptions

The supplied 10-page Scenario Reduction handout provides the six energy demand trajectories, logistic model and parameter ranges, and five factory observations. The probability example and deterministic uniform logistic samples are additional teaching examples. PCA standardizes with sample SD by default; the pipeline uses centered, unscaled trajectories because all time coordinates share units. K-means uses deterministic farthest-first initialization, except the handout K=3 example uses S1/S3/S5. Empty clusters retain their previous center. Scenario screening uses probability threshold and greedy RMS trajectory similarity; probability discarded is reported and retained weights are normalized. Pipeline screens by similarity only, projects using unweighted PCA of retained trajectories, then uses weighted K-means and actual nearest members. Cluster weight equals assigned probability. The pipeline reports the original and reduced weighted mean, endpoint range and full-trajectory assignment RMSE. Extreme preservation only applies at screening, not final clustering.

Sensitivity: first-order and total-effect variance decomposition exact for independent discrete uniform factorial levels; not a continuous Sobol estimator. Morris uses normalized inputs, fixed delta 2/3, four starts and both orders. Sensitivity is diagnostic in the integrated pipeline, not automatic parameter elimination. PCA reduces dimensions, not count. The standalone clustering module implements K-means; hierarchical, DBSCAN and fuzzy clustering are not included in this prototype.

Run node experiments/scenario-reduction/test_engine.js and python experiments/scenario-reduction/browser_test.py (Playwright Chromium installed). All computations are local; no dependencies in the website.
